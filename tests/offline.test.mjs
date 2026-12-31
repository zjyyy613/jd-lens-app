import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { createReview, reviewSummary, reviewText } from "../lib/jd-lens/manual-review.ts";

const page = readFileSync(new URL("../offline/JD-Lens.html", import.meta.url), "utf8").replace(/\r\n?/g, "\n");
const script = page.match(/<script type="module">([\s\S]+?)<\/script>/)[1];

test("offline file matches the generator, including browser-normalized script hash", () => {
  const path = fileURLToPath(new URL("../scripts/build-offline.mjs", import.meta.url));
  execFileSync(process.execPath, [path, "--check"], { stdio: "pipe" });
  const hash = createHash("sha256").update(script).digest("base64");
  assert.ok(page.includes(`default-src 'none'; script-src 'sha256-${hash}'`));
  assert.equal(page.match(/<script\b/gi).length, 1);
  assert.doesNotMatch(page, /\b(?:src|href)\s*=\s*["']|@import|\burl\s*\(/i);
  assert.doesNotMatch(script, /\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB|innerHTML|outerHTML|insertAdjacentHTML|eval)\b/);
});

test("embedded module preserves review behavior for Chinese, markup and ignored text", async () => {
  const core = script.slice(0, script.indexOf("const el = id =>"));
  const embedded = await import("data:text/javascript;charset=utf-8," + encodeURIComponent(core));
  const jd = "每周三天；<img src=x onerror=alert(1)>。C++ 或 Python 3.11\r\n每周三天";
  const rows = embedded.createReview(jd);
  assert.deepEqual(rows, createReview(jd));
  rows[0].category = "硬门槛";
  rows[0].note = "确认课表";
  rows[2].category = "忽略";
  assert.deepEqual(embedded.reviewSummary(rows), reviewSummary(rows));
  assert.equal(embedded.reviewText(rows), reviewText(rows));
  assert.match(embedded.reviewHint("每周至少 3 天，5 天优先"), /分开核对/);
});

test("editing a sample never carries notes into an identical personal requirement", async () => {
  // Exercise the actual click handlers with a small DOM stand-in and no browser dependency.
  const fixture = `
    const nodes = new Map();
    const window = { addEventListener() {} };
    const document = {
      getElementById(id) {
        if (!nodes.has(id)) nodes.set(id, this.createElement());
        return nodes.get(id);
      },
      createElement() {
        return { value:"", textContent:"", append() {}, replaceChildren() {},
          focus() {}, scrollIntoView() {}, toggleAttribute() {}, setAttribute() {} };
      }
    };
  `;
  const source = fixture + script + "\nexport { el, activeItems, choices };";
  const { el, activeItems, choices } = await import("data:text/javascript;charset=utf-8," + encodeURIComponent(source));
  el("example").onclick();
  assert.deepEqual(activeItems().map(({ category, status }) => [category, status]), [
    ["硬门槛", "满足"], ["加分项", "未满足"], ["核心能力", "满足"],
  ]);
  assert.match(activeItems()[2].note, /访谈.*需求清单.*汇报/);
  const title = activeItems()[0].text;
  activeItems()[0].note = "示例修改";
  el("own").onclick();
  for (const [index, status, words] of [[0, "未满足", /只能到岗 2 天/], [2, "待确认", /课表/]]) {
    choices[index].onclick();
    el("example").onclick();
    assert.equal(activeItems()[0].status, status);
    assert.match(el("schedule").textContent, words);
    assert.match(activeItems()[0].note, words);
    el("own").onclick();
  }
  choices[1].onclick();
  assert.equal(el("jd").value, "");
  el("jd").value = title;
  el("background").value = "个人经历";
  el("start").onclick();
  assert.deepEqual(activeItems(), createReview(title));
  activeItems()[0].note = "我的笔记";
  el("edit").onclick();
  el("example").onclick();
  assert.equal(activeItems()[0].note, "示例修改");
  el("edit").onclick();
  assert.equal(el("jd").value, title);
  assert.equal(el("background").value, "个人经历");
  el("cancel").onclick();
  assert.equal(activeItems()[0].note, "我的笔记");
  el("edit").onclick();
  el("background").value = "新课表，只能到岗两天";
  el("start").onclick();
  assert.equal(el("change").hidden, false);
  assert.equal(el("review").hidden, true);
  el("restore").onclick();
  assert.equal(el("background").value, "个人经历");
  el("edit").onclick();
  el("jd").value = "乙公司\n" + title;
  el("start").onclick();
  assert.equal(el("change").hidden, false);
  el("reuse").onclick();
  assert.equal(activeItems()[1].note, "我的笔记");
  el("edit").onclick();
  el("jd").value = "丙公司\n" + title;
  el("start").onclick();
  el("restart").onclick();
  assert.deepEqual(activeItems(), createReview("丙公司\n" + title));
});
