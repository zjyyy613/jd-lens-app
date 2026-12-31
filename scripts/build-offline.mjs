import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";

function read(path) {
  return readFileSync(new URL(path, import.meta.url), "utf8").replace(/\r\n?/g, "\n");
}

const source = stripTypeScriptTypes(read("../lib/jd-lens/manual-review.ts") + "\n" + read("../lib/jd-lens/availability.ts"))
  .replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n").trim();
const controller = read("checklist.js").replace(/^\/\* global .* \*\/\n/, "").trim();
const review = read("checklist.html").trim();
const check = process.argv.includes("--check");

function generate(template, target, extra = "") {
  const script = [source, controller, extra].filter(Boolean).join("\n\n");
  if (/<\/script/i.test(script)) throw new Error("Unexpected script delimiter in shared code");
  const html = read(template)
    .replace("/* decision-preview */", () => read("../app/decision.css").trim())
    .replace("/* site-styles */", () => read("site.css").trim())
    .replace("<!-- checklist -->", () => review)
    .replace("/* manual-review */", () => script);
  const body = html.match(/<script type="module">([\s\S]+?)<\/script>/)[1];
  const digest = createHash("sha256").update(body).digest("base64");
  const page = html.replace("SCRIPT_HASH", digest);
  if (check) {
    if (read(target) !== page) throw new Error("Run npm run offline to refresh " + target);
  } else {
    mkdirSync(new URL(".", new URL(target, import.meta.url)), { recursive: true });
    writeFileSync(new URL(target, import.meta.url), page);
  }
}

// Both distributable files use the same review engine and controls.
generate("offline-template.html", "../offline/JD-Lens.html");
generate("site.html", "../docs/index.html", read("site.js").trim());
