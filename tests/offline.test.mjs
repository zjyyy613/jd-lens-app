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
});
