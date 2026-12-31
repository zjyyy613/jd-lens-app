import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";
import * as manualReview from "../lib/jd-lens/manual-review.ts";
const require = createRequire(import.meta.url);
export const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

// Native unit tests execute actual TS/TSX with SDK/router doubles; no network,
// DOM emulator, React renderer, or new test dependency. Browser checks are separate.
export function load(path, doubles = {}, browser = undefined) {
  const code = ts.transpileModule(read(path), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  const loadedModule = { exports: {} };
  new Function("require", "module", "exports", "window", code)(
    (name) => name in doubles ? doubles[name] : require(name), loadedModule, loadedModule.exports, browser,
  );
  return loadedModule.exports;
}

export function componentHarness(path, { auth = {}, configured = true, status = "guest", props = {}, extraDoubles = {} } = {}) {
  const slots = [];
  let cursor = 0;
  const effects = [];
  const navigation = [];
  const state = { status };
  const jsx = (type, props) => ({ type, props });
  const doubles = {
    react: {
      useState(initial) {
        const index = cursor++;
        if (!(index in slots)) slots[index] = typeof initial === "function" ? initial() : initial;
        return [slots[index], (value) => { slots[index] = typeof value === "function" ? value(slots[index]) : value; }];
      },
      useRef(initial) {
        const index = cursor++;
        return slots[index] ??= { current: initial };
      },
      useEffect(effect) { effects.push(effect); },
      createContext: () => ({ Provider: "provider" }),
      useContext: () => state.status,
    },
    "react/jsx-runtime": { jsx, jsxs: jsx, Fragment: "fragment" },
    "next/link": "a",
    "next/navigation": { useRouter: () => ({ replace: (path) => navigation.push(path), refresh: () => navigation.push("refresh") }) },
    "@/lib/supabase/client": { createClient: () => configured ? { auth } : null },
    "@/lib/supabase/config": { getSupabaseConfig: () => configured ? { url: "https://example.supabase.co", key: "test" } : null },
    "./AuthProvider": { useAuthStatus: () => state.status },
    "@/lib/jd-lens/manual-review": manualReview,
    "./AuthControls": "controls",
  };
  const exports = load(path, { ...doubles, ...extraDoubles }, { location: { origin: "http://localhost:3000" } });
  const Component = exports.default ?? exports.AuthProvider;
  let tree;
  const render = () => { cursor = 0; tree = Component(props); return tree; };
  const nodes = (node) => !node || typeof node !== "object" ? [] : Array.isArray(node)
    ? node.flatMap(nodes) : [node, ...nodes(node.props?.children ?? null)];
  const find = (predicate) => { const node = nodes(tree).find(predicate); assert.ok(node, "expected element"); return node; };
  const text = (node) => node == null || typeof node === "boolean" ? "" : typeof node !== "object"
    ? String(node) : Array.isArray(node) ? node.map(text).join("") : text(node.props?.children ?? null);
  render();
  return { render, find, text: () => text(tree), navigation, effects, state,
    input(id, value) { find((n) => n.props?.id === id).props.onChange({ target: { value } }); render(); },
    async submit() { find((n) => n.type === "form").props.onSubmit({ preventDefault() {} }); await new Promise(setImmediate); render(); },
    async click(label) { const result = find((n) => n.type === "button" && text(n) === label).props.onClick(); await result; await new Promise(setImmediate); render(); },
  };
}
