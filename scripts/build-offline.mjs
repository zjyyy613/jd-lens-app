import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";

function read(path) {
  return readFileSync(new URL(path, import.meta.url), "utf8").replace(/\r\n?/g, "\n");
}

const source = stripTypeScriptTypes(read("../lib/jd-lens/manual-review.ts") + "\n" + read("../lib/jd-lens/availability.ts"))
  .replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n").trim();
if (/<\/script/i.test(source)) throw new Error("Unexpected script delimiter in shared code");

const html = read("offline-template.html")
  .replace("/* decision-preview */", () => read("../app/decision.css").trim())
  .replace("/* manual-review */", () => source);
const script = html.match(/<script type="module">([\s\S]+?)<\/script>/)[1];
const digest = createHash("sha256").update(script).digest("base64");
const page = html.replace("SCRIPT_HASH", digest);
const target = "../offline/JD-Lens.html";
if (process.argv.includes("--check")) {
  if (read(target) !== page) throw new Error("Run node scripts/build-offline.mjs to refresh offline/JD-Lens.html");
} else {
  mkdirSync(new URL("../offline/", import.meta.url), { recursive: true });
  writeFileSync(new URL(target, import.meta.url), page);
}
