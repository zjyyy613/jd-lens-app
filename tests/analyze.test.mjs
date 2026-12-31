import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { analysisClient, createAnalysisLimiter } from "../lib/jd-lens/analysis-limiter.ts";
import { analysisSchema } from "../lib/jd-lens/analysis-schema.ts";
import { validateAnalysis } from "../lib/jd-lens/validate-analysis.ts";
import { exampleJd, mockAnalysis } from "../lib/jd-lens/mock-analysis.ts";

// Resolve Next's existing alias for Node's native test runner; no test dependencies.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/lib/jd-lens/")) {
      return nextResolve(new URL(`../${specifier.slice(2)}.ts`, import.meta.url).href, context);
    }
    return nextResolve(specifier, context);
  },
});
const { POST } = await import("../app/api/analyze/route.ts");

function at(object, path) {
  return path.reduce((value, key) => value[key], object);
}

test("validator rejects missing, extra and mistyped fields throughout the contract", () => {
  assert.equal(validateAnalysis(mockAnalysis), true);
  let checked = 0;
  function visit(schema, value, path = []) {
    if (schema.type === "object") {
      assert.equal(schema.additionalProperties, false);
      assert.deepEqual([...schema.required].sort(), Object.keys(value).sort());
      for (const field of schema.required) {
        const missing = structuredClone(mockAnalysis);
        delete at(missing, path)[field];
        assert.equal(validateAnalysis(missing), false, `missing ${[...path, field].join(".")}`);
        checked++;
        visit(schema.properties[field], value[field], [...path, field]);
      }
      const extra = structuredClone(mockAnalysis);
      at(extra, path).confidence_score = 99;
      assert.equal(validateAnalysis(extra), false);
    } else if (schema.type === "array") {
      value.forEach((item, index) => visit(schema.items, item, [...path, index]));
    }
    if (path.length) {
      const invalid = structuredClone(mockAnalysis);
      at(invalid, path.slice(0, -1))[path.at(-1)] = 42;
      assert.equal(validateAnalysis(invalid), false, `type ${path.join(".")}`);
    }
    if (schema.enum) {
      const invalid = structuredClone(mockAnalysis);
      at(invalid, path.slice(0, -1))[path.at(-1)] = "invalid-enum";
      assert.equal(validateAnalysis(invalid), false, `enum ${path.join(".")}`);
    }
  }
  visit(analysisSchema, mockAnalysis);
  assert.ok(checked > 100);
  for (const value of [null, [], "analysis", 1]) assert.equal(validateAnalysis(value), false);
});

test("nullable job fields and empty actions are valid; broken references and count limits are rejected", () => {
  const valid = structuredClone(mockAnalysis);
  valid.job.title = valid.job.company = valid.job.location = null;
  valid.recommendation.pre_apply_actions = [];
  assert.equal(validateAnalysis(valid), true);
  const mutations = [
    (v) => { v.requirements[1].id = v.requirements[0].id; },
    (v) => { v.requirements[0].id = " "; },
    (v) => { v.gaps[0].related_requirement_ids = ["nonexistent"]; },
    (v) => { v.recommendation.key_reasons[0].related_requirement_ids = ["nonexistent"]; },
    (v) => { v.recommendation.pre_apply_actions[0].related_requirement_ids = ["nonexistent"]; },
    (v) => { v.gaps = Array(6).fill(v.gaps[0]); },
    (v) => { v.recommendation.key_reasons = [v.recommendation.key_reasons[0]]; },
    (v) => { v.recommendation.key_reasons = Array(5).fill(v.recommendation.key_reasons[0]); },
    (v) => { v.recommendation.pre_apply_actions = Array(4).fill(v.recommendation.pre_apply_actions[0]); },
  ];
  for (const mutate of mutations) {
    const invalid = structuredClone(mockAnalysis);
    mutate(invalid);
    assert.equal(validateAnalysis(invalid), false);
  }
});

function request(input, raw = false) {
  return new Request("http://localhost/api/analyze", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: raw ? input : JSON.stringify(input),
  });
}

function envelope(text = JSON.stringify(mockAnalysis)) {
  return {
    status: "completed", error: null, incomplete_details: null,
    output: [
      { type: "reasoning", content: [{ type: "reasoning_text", text: "not part of the analysis" }] },
      { type: "message", role: "assistant", status: "completed", content: [{ type: "output_text", text }] },
    ],
  };
}

test("Route Handler: input boundaries, upstream request and safe failure responses", async (t) => {
  const oldKey = process.env.DEEPSEEK_API_KEY;
  const errors = [];
  t.mock.method(console, "error", (...args) => errors.push(args));
  const fetchMock = t.mock.method(globalThis, "fetch", async () => { throw new Error("must not call upstream"); });
  try {
    delete process.env.DEEPSEEK_API_KEY;
    for (const input of [null, [], {}, { jd: 1, background: "经历" }, { jd: "JD", background: false },
      { jd: " \n", background: "经历" }, { jd: "JD", background: " " },
      { jd: "字".repeat(15001), background: "经历" }, { jd: "JD", background: "字".repeat(10001) }]) {
      const response = await POST(request(input));
      assert.equal(response.status, 400);
      assert.equal(typeof (await response.json()).error, "string");
    }
    assert.equal((await POST(request("{broken", true))).status, 400);
    assert.equal((await POST(request({ jd: "JD", background: "经历" }))).status, 500);
    assert.equal(fetchMock.mock.callCount(), 0);

    process.env.DEEPSEEK_API_KEY = "test-only-secret";
    const boundary = { jd: ` ${exampleJd.padEnd(15000, "字")} `, background: ` ${"字".repeat(10000)} ` };
    fetchMock.mock.mockImplementation(async (url, options) => {
      assert.equal(url, "https://api.deepseek.com/responses");
      assert.equal(options.headers.Authorization, "Bearer test-only-secret");
      assert.ok(options.signal instanceof AbortSignal);
      const payload = JSON.parse(options.body);
      assert.equal(payload.model, "deepseek-flash");
      assert.deepEqual(payload.reasoning, { effort: "low" });
      assert.equal(payload.stream, false);
      assert.equal(payload.max_output_tokens, 8192);
      assert.deepEqual(payload.text.format, { type: "json_schema", name: "jd_lens_analysis", schema: analysisSchema });
      assert.equal(payload.input[0].role, "system");
      assert.equal(payload.input[1].role, "user");
      const supplied = JSON.parse(payload.input[1].content.split("\n").slice(1).join("\n"));
      assert.equal(supplied["招聘 JD"].length, 15000);
      assert.equal(supplied["候选人背景"].length, 10000);
      return Response.json(envelope());
    });
    const success = await POST(request(boundary));
    assert.equal(success.status, 200);
    assert.equal(success.headers.get("Cache-Control"), "no-store");
    assert.deepEqual(await success.json(), mockAnalysis);

    fetchMock.mock.mockImplementation(async () => { throw new DOMException("private timeout details", "TimeoutError"); });
    const timedOut = await POST(request({ jd: exampleJd, background: "经历" }));
    assert.equal(timedOut.status, 504);
    assert.deepEqual(await timedOut.json(), { error: "这次分析没有成功，请稍后重试。" });

    // A perfectly shaped report for a different JD must not escape the server.
    fetchMock.mock.mockImplementation(async () => Response.json(envelope()));
    assert.equal((await POST(request({ jd: "销售岗，负责跟进客户。", background: "经历" }))).status, 502);

    const failures = [
      () => Response.json({ error: { message: "private upstream details" } }, { status: 401 }),
      () => Response.json({ error: "private upstream details" }, { status: 429 }),
      () => { throw new Error("test-only-secret private network error"); },
      () => new Response("not JSON"),
      () => Response.json({ ...envelope(), status: "incomplete", incomplete_details: { reason: "max_output_tokens" } }),
      () => Response.json({ ...envelope(), status: "failed" }),
      () => Response.json({ ...envelope(), output: [] }),
      () => Response.json(envelope("{broken")),
      () => Response.json(envelope(JSON.stringify({ ...mockAnalysis, percentage: 80 }))),
      () => Response.json(envelope(JSON.stringify({ ...mockAnalysis, requirements: [{ candidate_status: "unknown" }] }))),
      () => Response.json({ ...envelope(), output: [{ type: "message", role: "assistant", status: "completed", content: [{ type: "refusal", refusal: "private detail" }] }] }),
    ];
    for (const failure of failures) {
      fetchMock.mock.mockImplementation(async () => failure());
      const failed = await POST(request({ jd: exampleJd, background: "经历" }));
      assert.equal(failed.status, 502);
      assert.deepEqual(await failed.json(), { error: "这次分析没有成功，请稍后重试。" });
    }
    const logs = JSON.stringify(errors);
    assert.equal(logs.includes("private"), false);
    assert.equal(logs.includes("test-only-secret"), false);
    assert.ok(errors.some(([, detail]) => detail.stage === "output_contract"));
    assert.ok(errors.some(([, detail]) => detail.timeout === true));
  } finally {
    if (oldKey === undefined) delete process.env.DEEPSEEK_API_KEY;
    else process.env.DEEPSEEK_API_KEY = oldKey;
  }
});

function preserveEnv(t, ...keys) {
  for (const key of keys) {
    const before = process.env[key];
    t.after(() => {
      if (before === undefined) delete process.env[key];
      else process.env[key] = before;
    });
  }
}

test("Only trusted single IP headers identify clients", (t) => {
  preserveEnv(t, "VERCEL", "ANALYZE_TRUSTED_IP_HEADER");
  delete process.env.VERCEL;
  delete process.env.ANALYZE_TRUSTED_IP_HEADER;
  const headers = new Headers({
    "x-forwarded-for": "192.0.2.1", "x-real-ip": "192.0.2.2",
    "x-vercel-forwarded-for": "2001:db8::1",
  });
  assert.equal(analysisClient(headers), null);
  process.env.ANALYZE_TRUSTED_IP_HEADER = "X-Real-IP";
  const selfHosted = analysisClient(headers);
  assert.ok(selfHosted);
  headers.set("x-real-ip", "192.0.2.2, 192.0.2.3");
  assert.equal(analysisClient(headers), null);
  process.env.VERCEL = "1";
  const vercel = analysisClient(headers);
  assert.ok(vercel);
  assert.notEqual(vercel, selfHosted);
  headers.set("x-vercel-forwarded-for", "2001:db8:0:0::1");
  assert.equal(analysisClient(headers), vercel);
});

test("Sliding window and concurrency apply independently, with bounded instance fallback", () => {
  const admit = createAnalysisLimiter();
  const first = admit("a", 0);
  const second = admit("a", 0);
  assert.equal(admit("a", 1).retryAfter, 5);
  admit("b", 2).release();
  first.release();
  second.release();
  for (let i = 0; i < 4; i++) admit("a", 10).release();
  assert.equal(admit("a", 5000).retryAfter, 55);
  for (let i = 0; i < 23; i++) admit(null, 6000).release();
  assert.equal(admit("new", 6001).retryAfter, 54);
  const running = Array.from({ length: 8 }, () => admit(null, 66_000));
  assert.equal(admit("new", 126_000).retryAfter, 5);
  running.forEach((call) => call.release());
  admit("a", 126_000).release();
});

test("Route Handler refuses wrong media, cross-site, oversized and aborted requests before fetching", async (t) => {
  preserveEnv(t, "DEEPSEEK_API_KEY");
  process.env.DEEPSEEK_API_KEY = "test-only";
  const fetchMock = t.mock.method(globalThis, "fetch", async () => Response.json(envelope()));
  const valid = { jd: exampleJd, background: "经历" };
  for (const [header, value, status] of [
    ["content-type", "text/plain", 415], ["sec-fetch-site", "cross-site", 403],
    ["content-length", "163841", 413],
  ]) {
    const req = request(valid);
    req.headers.set(header, value);
    assert.equal((await POST(req)).status, status);
  }
  const oversized = request({ ...valid, padding: "字".repeat(55000) });
  oversized.headers.set("content-length", "1");
  assert.equal((await POST(oversized)).status, 413);
  assert.equal((await POST(new Request(request(valid), { signal: AbortSignal.abort() }))).status, 499);
  assert.equal(fetchMock.mock.callCount(), 0);

  const bytes = new TextEncoder().encode(JSON.stringify(valid));
  const streamed = new Request("http://localhost/api/analyze", {
    method: "POST", headers: { "Content-Type": "application/json; charset=utf-8" },
    duplex: "half",
    body: new ReadableStream({
      start(controller) {
        for (const byte of bytes) controller.enqueue(Uint8Array.of(byte));
        controller.enqueue(new Uint8Array(160 * 1024 - bytes.length).fill(32));
        controller.close();
      },
    }),
  });
  assert.equal((await POST(streamed)).status, 200);
  assert.equal(fetchMock.mock.callCount(), 1);
});

test("Route Handler cancels upstream on disconnect and returns Retry-After before a seventh call", async (t) => {
  preserveEnv(t, "VERCEL", "DEEPSEEK_API_KEY");
  process.env.VERCEL = "1";
  process.env.DEEPSEEK_API_KEY = "test-only";
  const make = () => {
    const req = request({ jd: exampleJd, background: "经历" });
    req.headers.set("x-vercel-forwarded-for", "192.0.2.10");
    return req;
  };
  const controller = new AbortController();
  const fetchMock = t.mock.method(globalThis, "fetch", async (_, { signal }) => {
    controller.abort();
    signal.throwIfAborted();
    return Response.json(envelope());
  });
  assert.equal((await POST(new Request(make(), { signal: controller.signal }))).status, 499);
  for (let i = 0; i < 5; i++) assert.equal((await POST(make())).status, 200);
  const blocked = await POST(make());
  assert.equal(blocked.status, 429);
  assert.ok(Number(blocked.headers.get("Retry-After")) > 0);
  assert.equal(blocked.headers.get("Cache-Control"), "no-store");
  assert.equal(typeof (await blocked.json()).error, "string");
  assert.equal(fetchMock.mock.callCount(), 6);
});
