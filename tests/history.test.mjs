import assert from "node:assert/strict";
import { test } from "node:test";
import { load, componentHarness } from "./helpers.mjs";
import { exampleJd, mockAnalysis } from "../lib/jd-lens/mock-analysis.ts";
import { validateAnalysis, validateGeneratedAnalysis } from "../lib/jd-lens/validate-analysis.ts";

const id = "11111111-1111-4111-8111-111111111111";
const validation = { validateAnalysis, validateGeneratedAnalysis };
const row = { id, user_id: "current-user", job_title: null, company: null, verdict: "有条件投递", created_at: "2026-09-17T12:36:00Z", analysis_result: mockAnalysis, jd_text: " 原始 JD\n完整文本 ", candidate_background: " 当时背景\n完整经历 " };

function database({ user = { id: "current-user" }, authError = null, data = [], error = null, reject = false } = {}) {
  const calls = [];
  const query = {
    delete() { calls.push(["delete"]); return this; },
    select(fields) { calls.push(["select", fields]); return this; },
    eq(key, value) { calls.push(["eq", key, value]); return this; },
    order(key, options) { calls.push(["order", key, options]); return this; },
    maybeSingle() { calls.push(["maybeSingle"]); return this; },
    then(resolve, fail) { return (reject ? Promise.reject(new Error("private database detail")) : Promise.resolve({ data, error })).then(resolve, fail); },
    async insert(value) { calls.push(["insert", value]); if (reject) throw new Error("private"); return { error }; },
  };
  const supabase = {
    auth: { getUser: async () => ({ data: { user }, error: authError }) },
    from(table) { calls.push(["from", table]); return query; },
  };
  return { calls, supabase };
}

function actions(db) {
  return load("lib/history/actions.ts", {
    "@/lib/supabase/server": { createClient: async () => db.supabase },
    "@/lib/jd-lens/validate-analysis": validation,
    "next/cache": { revalidatePath() {} },
  });
}

function queries(db) {
  return load("lib/history/queries.ts", {
    "server-only": {},
    "@/lib/supabase/server": { createClient: async () => db.supabase },
    "@/lib/jd-lens/validate-analysis": validation,
    "next/navigation": { redirect(path) { throw new Error(`redirect:${path}`); } },
  });
}

test("History writes use verified user identity, complete snapshots and database defaults", async () => {
  const db = database();
  const result = structuredClone(mockAnalysis);
  result.job.title = result.job.company = null;
  const jd = "  " + exampleJd + "\n";
  const background = " 背景原始输入\n";
  assert.equal(await actions(db).saveAnalysisHistory(jd, background, result), true);
  const inserts = db.calls.filter(([kind]) => kind === "insert");
  assert.equal(inserts.length, 1);
  assert.deepEqual(inserts[0][1], {
    user_id: "current-user", job_title: null, company: null,
    verdict: result.recommendation.verdict, jd_text: jd, candidate_background: background, analysis_result: result,
  });
  assert.equal("created_at" in inserts[0][1], false);
  assert.equal("id" in inserts[0][1], false);
});

test("a new snapshot must match the submitted JD, while old reports remain readable", async () => {
  const db = database({ data: row });
  assert.equal(await actions(db).saveAnalysisHistory("每周到岗五天，销售实习生", "背景", mockAnalysis, "current-user"), false);
  assert.deepEqual(db.calls, []);
  assert.deepEqual(await queries(db).getHistoryDetail(id), row);
});

test("Guests, invalid sessions and invalid results cannot INSERT; failures never retry", async () => {
  for (const settings of [{ user: null }, { authError: new Error("expired") }]) {
    const db = database(settings);
    assert.equal(await actions(db).saveAnalysisHistory(exampleJd, "背景", mockAnalysis), false);
    assert.deepEqual(db.calls, []);
  }
  const db = database();
  for (const args of [["", "背景", mockAnalysis], ["JD", " ", mockAnalysis], ["JD", "背景", {}], ["JD", "背景", { ...mockAnalysis, user_id: "other" }]]) {
    assert.equal(await actions(db).saveAnalysisHistory(...args), false);
  }
  assert.deepEqual(db.calls, []);
  for (const settings of [{ error: { message: "private" } }, { reject: true }]) {
    const failed = database(settings);
    assert.equal(await actions(failed).saveAnalysisHistory(exampleJd, "背景", mockAnalysis), false);
    assert.equal(failed.calls.filter(([kind]) => kind === "insert").length, 1);
  }
});

function demo(status, saveAnalysisHistory) {
  return componentHarness("components/jd-lens/JdLensDemo.tsx", { extraDoubles: {
    "@/components/auth/AuthProvider": { useAuthStatus: () => status, useAuthUserId: () => status === "authenticated" ? "current-user" : null },
    "@/components/auth/AuthControls": "auth-controls",
    "@/lib/history/actions": { saveAnalysisHistory },
    "@/lib/jd-lens/validate-analysis": validation,
    "@/lib/jd-lens/privacy": { redactContacts: (value) => value },
    "./Icon": "icon",
    "./ManualReview": "manual-review",
    "./DecisionPreview": "preview",
    "./AnalysisResult": "analysis-result",
  } });
}

test("Guest success and analyze failures never save; authenticated success saves only once per submission", async (t) => {
  let saves = 0;
  let analysisCalls = 0;
  t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url, "/api/analyze"); analysisCalls++;
    return Response.json(mockAnalysis);
  });
  const save = async () => { saves++; return true; };
  const guest = demo("guest", save);
  guest.input("jd", "JD"); guest.input("background", "背景"); await guest.submit();
  assert.equal(saves, 0);
  guest.find((n) => n.type === "analysis-result");
  const user = demo("authenticated", save);
  user.input("jd", "JD"); user.input("background", "背景"); await user.submit();
  assert.equal(saves, 1);
  user.render(); user.render();
  assert.equal(saves, 1);
  await user.submit(); assert.equal(saves, 2);
  assert.equal(analysisCalls, 3);
  for (const response of [Response.json({ error: "failed" }, { status: 502 }), Response.json({ malformed: true })]) {
    t.mock.method(globalThis, "fetch", async () => response);
    await user.submit();
    assert.equal(saves, 2);
  }
});

test("Saving failure preserves visible analysis and cannot overwrite a newer result", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json(mockAnalysis));
  for (const save of [async () => false, async () => { throw new Error("network"); }]) {
    const user = demo("authenticated", save);
    user.input("jd", " JD 原文 "); user.input("background", " 背景原文 "); await user.submit();
    assert.match(user.text(), /分析完成，但历史记录保存失败/);
    user.find((n) => n.type === "analysis-result");
  }
  let failFirst;
  let count = 0;
  const user = demo("authenticated", async (jd, background) => {
    count++; assert.equal(jd, " JD 原文 "); assert.equal(background, " 背景原文 ");
    if (count === 1) return new Promise((resolve) => { failFirst = resolve; });
    return true;
  });
  user.input("jd", " JD 原文 "); user.input("background", " 背景原文 ");
  await user.submit(); await user.submit();
  failFirst(false); await new Promise(setImmediate); user.render();
  assert.equal(count, 2);
  assert.doesNotMatch(user.text(), /保存失败/);
  user.find((n) => n.type === "analysis-result");
});

test("History requires authentication and queries only current user's rows in descending time", async () => {
  const guest = database({ user: null });
  await assert.rejects(queries(guest).getHistoryList(), /redirect:\/login/);
  await assert.rejects(queries(guest).getHistoryDetail(id), /redirect:\/login/);
  assert.deepEqual(guest.calls, []);
  const own = database({ data: [row] });
  assert.match(queries(own).formatHistoryTime(row.created_at), /20:36/);
  assert.equal(queries(own).formatHistoryTime("infinity"), "时间未知");
  assert.deepEqual(await queries(own).getHistoryList(), [row]);
  assert.ok(own.calls.some((call) => JSON.stringify(call) === JSON.stringify(["eq", "user_id", "current-user"])));
  assert.ok(own.calls.some((call) => JSON.stringify(call) === JSON.stringify(["order", "created_at", { ascending: false }])));
  assert.equal(own.calls.find(([kind]) => kind === "select")[1].includes("jd_text"), false);
  const detail = database({ data: row });
  assert.deepEqual(await queries(detail).getHistoryDetail(id), row);
  const selected = detail.calls.find(([kind]) => kind === "select")[1].split(", ");
  assert.ok(selected.includes("jd_text"));
  assert.ok(selected.includes("candidate_background"));
  assert.ok(detail.calls.some(([kind, key, value]) => kind === "eq" && key === "user_id" && value === "current-user"));
  assert.ok(detail.calls.some(([kind, key, value]) => kind === "eq" && key === "id" && value === id));
  for (const settings of [{ data: null }, { error: { message: "private" } }, { reject: true }, { data: { ...row, analysis_result: {} } }]) {
    assert.equal(await queries(database(settings)).getHistoryDetail(id), null);
  }
  const invalid = database();
  assert.equal(await queries(invalid).getHistoryDetail("invalid-id"), null);
  assert.deepEqual(invalid.calls, []);
});

function descendants(node) {
  if (!node || typeof node !== "object") return [];
  return Array.isArray(node) ? node.flatMap(descendants) : [node, ...descendants(node.props?.children)];
}
function text(node) {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node !== "object") return String(node);
  return Array.isArray(node) ? node.map(text).join("") : text(node.props?.children);
}

test("History pages render empty/error states and reuse the saved result without analyzing", async (t) => {
  t.mock.method(globalThis, "fetch", () => { throw new Error("History must not call analysis or DeepSeek"); });
  const doubles = {
    "next/link": "a", "@/components/auth/AuthControls": "auth-controls",
    "@/components/jd-lens/AnalysisResult": "analysis-result",
    "@/components/history/HistoryOwner": "history-owner",
    "@/components/history/HistoryList": "history-list",
    "@/components/history/HistoryInput": "history-input",
    "@/lib/history/queries": { getHistoryList: async () => [], getHistoryDetail: async () => row, formatHistoryTime: () => "2026-09-17 20:36" },
  };
  const list = load("app/history/page.tsx", doubles).default;
  assert.match(text(await list()), /还没有分析记录/);
  doubles["@/lib/history/queries"].getHistoryList = async () => [row];
  const populated = await list();
  const entries = descendants(populated).find((n) => n.type === "history-list").props.records;
  assert.equal(descendants(populated).find((n) => n.type === "history-owner").props.ownerId, row.user_id);
  assert.deepEqual(Object.keys(entries[0]).sort(), ["company", "created_at", "displayTime", "id", "job_title", "verdict"]);
  const rendered = historyList(entries).render();
  assert.match(text(rendered), /未识别岗位名称/);
  assert.doesNotMatch(text(rendered), /null/);
  assert.ok(descendants(rendered).some((n) => n.props?.href === `/history/${id}`));
  doubles["@/lib/history/queries"].getHistoryList = async () => null;
  assert.match(text(await list()), /暂时无法读取/);
  const detail = load("app/history/[id]/page.tsx", doubles).default;
  const tree = await detail({ params: Promise.resolve({ id }) });
  assert.equal(descendants(tree).find((n) => n.type === "history-owner").props.ownerId, row.user_id);
  assert.equal(descendants(tree).find((n) => n.type === "analysis-result").props.result, mockAnalysis);
  const inputs = descendants(tree).filter((n) => n.type === "history-input");
  assert.deepEqual(inputs.map((n) => n.props), [
    { title: "原始招聘 JD", text: row.jd_text, copyLabel: "复制 JD" },
    { title: "当时候选人背景", text: row.candidate_background, copyLabel: "复制背景" },
  ]);
  assert.ok(descendants(tree).indexOf(inputs[1]) < descendants(tree).findIndex((n) => n.type === "analysis-result"));
  assert.match(text(tree), /返回历史记录/);
  doubles["@/lib/history/queries"].getHistoryDetail = async () => null;
  assert.match(text(await detail({ params: Promise.resolve({ id }) })), /记录不存在或暂时无法读取/);
});

test("Original input disclosures are collapsed/read-only and copy exact snapshots with safe feedback", async (t) => {
  const clipboardDescriptor = Object.getOwnPropertyDescriptor(navigator, "clipboard");
  const copied = [];
  let reset;
  t.mock.method(globalThis, "setTimeout", (callback) => { reset = callback; return 1; });
  t.mock.method(globalThis, "clearTimeout", () => {});
  const network = t.mock.method(globalThis, "fetch", () => { throw new Error("no network allowed"); });
  try {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (value) => { copied.push(value); } } });
    for (const [title, value, copyLabel] of [["原始招聘 JD", row.jd_text, "复制 JD"], ["当时候选人背景", row.candidate_background, "复制背景"]]) {
      const h = componentHarness("components/history/HistoryInput.tsx", { props: { title, text: value, copyLabel } });
      assert.equal(h.find((n) => n.type === "details").props.open, undefined);
      assert.equal(h.find((n) => n.type === "summary").props.children, title);
      assert.equal(h.find((n) => n.props?.className === "history-input-text").props.children, value);
      assert.equal(descendants(h.render()).some((n) => ["input", "textarea", "form"].includes(n.type) || n.props?.contentEditable), false);
      await h.click(copyLabel);
      assert.equal(copied.at(-1), value);
      assert.match(h.text(), /已复制/);
      reset(); h.render(); assert.doesNotMatch(h.text(), /已复制/);
    }
    navigator.clipboard.writeText = async () => { throw new Error("private failure"); };
    const failed = componentHarness("components/history/HistoryInput.tsx", { props: { title: "原始招聘 JD", text: row.jd_text, copyLabel: "复制 JD" } });
    await failed.click("复制 JD");
    assert.match(failed.text(), /复制失败，请手动选择文本复制/);
    assert.doesNotMatch(failed.text(), /private failure/);
    assert.equal(network.mock.callCount(), 0);
  } finally {
    if (clipboardDescriptor) Object.defineProperty(navigator, "clipboard", clipboardDescriptor);
    else delete navigator.clipboard;
  }
});

test("An account switch cannot save a previous user's snapshot or display stale history", async () => {
  const db = database();
  assert.equal(await actions(db).saveAnalysisHistory(exampleJd, "背景", mockAnalysis, "other"), false);
  assert.deepEqual(db.calls, []);
  assert.equal(await actions(db).saveAnalysisHistory(exampleJd, "背景", mockAnalysis, "current-user"), true);
  const other = { ...row, user_id: "other" };
  assert.equal(await queries(database({ data: [row, other] })).getHistoryList(), null);
  assert.equal(await queries(database({ data: other })).getHistoryDetail(id), null);

  let userId = "current-user";
  let status = "authenticated";
  const guard = componentHarness("components/history/HistoryOwner.tsx", {
    props: { ownerId: row.user_id, children: "private snapshot" },
    extraDoubles: { "@/components/auth/AuthProvider": { useAuthStatus: () => status, useAuthUserId: () => userId } },
  });
  assert.match(guard.text(), /private snapshot/);
  userId = "other";
  guard.render();
  assert.doesNotMatch(guard.text(), /private/);
  for (status of ["guest", "loading"]) {
    userId = null;
    guard.render();
    assert.doesNotMatch(guard.text(), /private/);
  }
});

test("DELETE requires a valid UUID, verified owner filter and one matching deleted ID", async () => {
  const db = database({ data: { id } });
  for (const invalid of [null, [id], "", "other", id + ",id.neq.1"]) {
    assert.equal(await actions(db).deleteAnalysisHistory(invalid), false);
  }
  assert.deepEqual(db.calls, []);
  for (const config of [{ user: null }, { authError: new Error("expired") }]) {
    const guest = database(config);
    assert.equal(await actions(guest).deleteAnalysisHistory(id), false);
    assert.deepEqual(guest.calls, []);
  }
  assert.equal(await actions(db).deleteAnalysisHistory(id), true);
  assert.deepEqual(db.calls, [["from", "analysis_history"], ["delete"], ["eq", "user_id", "current-user"], ["eq", "id", id], ["select", "id"], ["maybeSingle"]]);
  for (const config of [{ data: null }, { data: { id: "wrong" } }, { error: { message: "private" } }, { reject: true }]) {
    const failed = database(config);
    assert.equal(await actions(failed).deleteAnalysisHistory(id), false);
    assert.equal(failed.calls.filter(([op]) => op === "delete").length, 1);
  }
});

function historyList(records, deleteAnalysisHistory) {
  return componentHarness("components/history/HistoryList.tsx", {
    props: { records },
    extraDoubles: { "@/lib/history/actions": { deleteAnalysisHistory }, "./HistoryList.module.css": {} },
  });
}

test("Local search combines company or job with an exact verdict and never deletes on cancel", async () => {
  const records = [{ ...row, company: "Alpha", job_title: "UX 设计师" }, { ...row, id: "second", company: "Beta", verdict: "建议投递" }];
  const calls = [];
  const list = historyList(records, async (value) => { calls.push(value); return true; });
  list.input("history-search", "  ux ");
  assert.match(list.text(), /Alpha/);
  assert.doesNotMatch(list.text(), /Beta/);
  list.input("history-search", "alp");
  list.input("history-verdict", "建议投递");
  assert.match(list.text(), /没有符合/);
  await list.click("清空筛选");
  await list.click("删除");
  assert.match(list.text(), /招聘 JD、个人背景和分析结果都无法恢复/);
  await list.click("取消");
  assert.deepEqual(calls, []);
  await list.click("删除");
  await list.click("确认删除");
  assert.deepEqual(calls, [id]);
  assert.match(list.text(), /已删除这条记录/);
  assert.doesNotMatch(list.text(), /Alpha/);
  assert.match(list.text(), /Beta/);
});

test("Unconfirmed DELETE keeps the row with a safe retry message", async () => {
  for (const remove of [async () => false, async () => { throw new Error("private"); }]) {
    const list = historyList([{ ...row, company: "Example" }], remove);
    await list.click("删除");
    await list.click("确认删除");
    assert.match(list.text(), /Example/);
    assert.match(list.text(), /无法确认删除结果/);
    assert.doesNotMatch(list.text(), /private/);
  }
});

test("Pending removal locks the selected row and filters until the request resolves", async () => {
  let finish;
  let calls = 0;
  const list = historyList([row], () => {
    calls++;
    return new Promise((resolve) => { finish = resolve; });
  });
  await list.click("删除");
  const pending = list.click("确认删除");
  list.render();
  assert.equal(list.find((node) => node.props?.id === "history-search").props.disabled, true);
  assert.equal(list.find((node) => node.props?.children === "取消").props.disabled, true);
  await list.click("正在删除…");
  assert.equal(calls, 1);
  finish(true);
  await pending;
  assert.match(list.text(), /已删除/);
});
