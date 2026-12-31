import assert from "node:assert/strict";
import { test } from "node:test";
import { componentHarness } from "./helpers.mjs";
import { mockAnalysis, exampleJd, exampleBackground } from "../lib/jd-lens/mock-analysis.ts";
import { validateGeneratedAnalysis } from "../lib/jd-lens/validate-analysis.ts";
import { actionText, reportText } from "../lib/jd-lens/report.ts";
import { redactContacts } from "../lib/jd-lens/privacy.ts";
import { availabilityExamples } from "../lib/jd-lens/availability.ts";

function workspace(saveAnalysisHistory, modelAvailable = true) {
  return componentHarness("components/jd-lens/JdLensDemo.tsx", { props: { modelAvailable }, extraDoubles: {
    "@/components/auth/AuthProvider": { useAuthStatus: () => "authenticated", useAuthUserId: () => "owner" },
    "@/components/auth/AuthControls": "auth-controls",
    "@/lib/history/actions": { saveAnalysisHistory },
    "@/lib/jd-lens/validate-analysis": { validateAnalysis: validateGeneratedAnalysis },
    "@/lib/jd-lens/privacy": { redactContacts },
    "./Icon": "icon", "./ManualReview": "manual-review", "./AnalysisResult": "report",
    "./DecisionPreview": "preview",
  } });
}

test("the availability example changes the next step without a submission", async (t) => {
  const network = t.mock.method(globalThis, "fetch", async () => assert.fail("no network"));
  const start = t.mock.fn();
  const ui = componentHarness("components/jd-lens/DecisionPreview.tsx", {
    props: { onStart: start }, extraDoubles: { "@/lib/jd-lens/availability": { availabilityExamples } },
  });
  assert.match(ui.text(), /出勤达标/);
  await ui.click("只能去 2 天");
  assert.match(ui.text(), /先问清出勤/);
  assert.doesNotMatch(ui.text(), /出勤达标/);
  await ui.click("课表还没定");
  assert.match(ui.text(), /待确认/);
  await ui.click("能去 3 天");
  assert.match(ui.text(), /加分项/);
  assert.equal(start.mock.callCount(), 0);
  await ui.click("核对我的 JD");
  assert.equal(start.mock.callCount(), 1);
  assert.equal(network.mock.callCount(), 0);
});

test("the sample uses actual JD excerpts, passes generation checks and exports checked actions", () => {
  assert.equal(validateGeneratedAnalysis(mockAnalysis), true);
  for (const item of mockAnalysis.requirements) assert.ok(exampleJd.includes(item.jd_evidence), item.id);
  const progress = new Set([0]);
  const output = reportText(mockAnalysis, progress, true);
  assert.match(output, /虚构示例报告/);
  assert.match(output, /\[x\] 先核对/);
  assert.match(output, /\[ \] 把现有/);
  assert.ok(!output.includes(exampleBackground));
  assert.equal(actionText({ ...mockAnalysis, recommendation: { pre_apply_actions: [] } }, progress), "");
});

test("local redaction masks common contacts without changing dates, schedules or short numbers", () => {
  const input = "赵同学 2026-08 3天 123456 138-0000-0000 +86 139 0000 0000 user+hr@example.org 11000020000101001X";
  const safe = redactContacts(input);
  assert.equal(safe, "赵同学 2026-08 3天 123456 【手机号已隐藏】 【手机号已隐藏】 【邮箱已隐藏】 【证件号已隐藏】");
  assert.equal(redactContacts(safe), safe);
});

test("without an API key a JD alone opens manual mode with zero calls or saves", async (t) => {
  const network = t.mock.method(globalThis, "fetch", async () => Response.json(mockAnalysis));
  const saves = t.mock.fn();
  const ui = workspace(saves, false);
  await ui.submit();
  assert.doesNotMatch(ui.text(), /请补充你的真实经历/);
  ui.input("jd", exampleJd);
  await ui.submit();
  const rows = ui.find(n => n.type === "manual-review").props.initialItems;
  assert.equal(rows[0].text, "AI 产品实习生");
  assert.ok(rows.some(row => row.text.includes("每周至少实习")));
  assert.equal(network.mock.callCount(), 0);
  assert.equal(saves.mock.callCount(), 0);
});

test("a contact requires confirmation after every edit and only masked text reaches analysis and history", async (t) => {
  const network = t.mock.method(globalThis, "fetch", async () => Response.json(mockAnalysis));
  const save = t.mock.fn(async () => true);
  const ui = workspace(save);
  ui.input("jd", exampleJd);
  ui.input("background", "联系 user@example.org");
  await ui.submit();
  assert.match(ui.text(), /确认发送原文/);
  ui.input("background", "另一地址 user@example.org");
  await ui.submit();
  assert.equal(network.mock.callCount(), 0);
  await ui.click("在本页遮盖识别到的信息");
  await ui.submit();
  assert.equal(network.mock.callCount(), 1);
  assert.equal(JSON.parse(network.mock.calls[0].arguments[1].body).background, "另一地址 【邮箱已隐藏】");
  assert.equal(save.mock.callCount(), 1);
  assert.equal(save.mock.calls[0].arguments[1], "另一地址 【邮箱已隐藏】");
  assert.equal(save.mock.calls[0].arguments[3], "owner");
});

test("saving is optional even when signed in", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json(mockAnalysis));
  const saves = t.mock.fn();
  const ui = workspace(saves);
  ui.input("jd", exampleJd);
  ui.input("background", exampleBackground);
  ui.find(n => n.props?.type === "checkbox").props.onChange({ target: { checked: false } });
  ui.render();
  await ui.submit();
  ui.find(n => n.type === "report");
  assert.equal(saves.mock.callCount(), 0);
  assert.match(ui.text(), /本次未保存/);
});

test("pasted mobile variants require consent before transmission, including after manual review", async (t) => {
  const send = t.mock.method(globalThis, "fetch", async () => assert.fail("no network"));
  const ui = workspace(t.mock.fn());
  ui.input("jd", exampleJd);
  for (const mobile of ["138\u00a00000\u00a00000", "138‑0000‑0000", "１３８００００００００"]) {
    ui.input("background", "联系 " + mobile);
    await ui.submit();
    assert.match(ui.text(), /确认发送原文/);
    assert.equal(send.mock.callCount(), 0);
  }
  await ui.click("本地核对");
  assert.doesNotMatch(ui.text(), /确认发送原文/);
  assert.equal(send.mock.callCount(), 0);
});

test("web checklist preserves notes on return and never silently transfers them to another job", async (t) => {
  const original = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = (callback) => callback();
  t.after(() => {
    if (original) globalThis.requestAnimationFrame = original;
    else delete globalThis.requestAnimationFrame;
  });
  const ui = workspace(t.mock.fn(), false);
  const review = () => ui.find(n => n.type === "manual-review").props;
  ui.input("jd", "甲公司\n每周三天");
  await ui.submit();
  const items = review().initialItems;
  const edited = [items[0], { ...items[1], note: "甲公司周一到周三", status: "满足" }];
  review().onEdit(edited, 0);
  ui.render();
  await ui.submit();
  assert.deepEqual(review().initialItems, edited);
  review().onEdit(edited, 0);
  ui.render();
  ui.input("jd", "乙公司\n每周三天");
  await ui.submit();
  assert.match(ui.text(), /可沿用 1 条/);
  await ui.click("全部重新核对");
  assert.equal(review().initialItems[1].note, "");
  assert.equal(review().initialItems[1].status, "待确认");
});
