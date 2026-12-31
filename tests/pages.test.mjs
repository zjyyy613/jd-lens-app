import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

const file = (path) => new URL("../docs/" + path, import.meta.url);
const page = readFileSync(file("index.html"), "utf8").replace(/\r\n?/g, "\n");
const body = page.match(/<script type="module">([\s\S]*?)<\/script>/)[1];

test("the public checklist runs only the bundled module with no upload or remote assets", () => {
  const digest = createHash("sha256").update(body).digest("base64");
  assert.ok(page.includes("script-src 'sha256-" + digest + "'"));
  assert.ok(page.includes("connect-src 'none'"));
  assert.ok(page.includes("form-action 'none'"));
  assert.equal(page.match(/<script\b/gi).length, 1);
  assert.doesNotMatch(page, /<form\b|<iframe\b|@import|\burl\s*\(|\bsrc="(?:https?:|\/\/)/i);
  assert.doesNotMatch(body, /\b(?:fetch|XMLHttpRequest|sendBeacon|WebSocket|localStorage|sessionStorage|indexedDB|innerHTML|eval)\b/);
  assert.match(body, /clipboard\.writeText\(url\)/);
  assert.match(body, /const url = document\.querySelector\('link\[rel="canonical"\]'\)\.href/);
});

test("Pages URLs resolve under the repository path and every referenced local asset exists", () => {
  assert.ok(existsSync(file(".nojekyll")));
  const base = "https://zjyyy613.github.io/jd-lens-app/";
  assert.ok(page.includes('<link rel="canonical" href="' + base + '">'));
  const existing = (path) => {
    const target = new URL(path, base);
    assert.ok(target.href.startsWith(base));
    assert.ok(existsSync(file(target.href.slice(base.length))), path);
  };
  for (const [, path] of page.matchAll(/(?:src|href)="([^"#]+)"/g)) {
    if (path.startsWith("https://github.com/zjyyy613/jd-lens-app")) continue;
    existing(path);
  }
  existing(page.match(/property="og:image" content="([^"]+)"/)[1]);
  for (const [, link] of page.matchAll(/href="#([^"]+)"/g)) {
    assert.ok(page.includes('id="' + link + '"'), link);
  }
  for (const [, id] of body.matchAll(/\bel\("([^"]+)"\)/g)) assert.ok(page.includes('id="' + id + '"'), id);
});
