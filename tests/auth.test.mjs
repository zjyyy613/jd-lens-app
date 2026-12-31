import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { read, load, componentHarness } from "./helpers.mjs";
const require = createRequire(import.meta.url);

test("OTP validates email, creates first account, verifies code, resets after address edit", async () => {
  const calls = [];
  const h = componentHarness("components/auth/LoginForm.tsx", { auth: {
    signInWithOtp: async (args) => { calls.push(args); return { error: null }; },
    verifyOtp: async (args) => { calls.push(args); return { data: { session: {} }, error: null }; },
  } });
  await h.submit();
  assert.match(h.text(), /有效的邮箱/);
  assert.equal(calls.length, 0);
  h.input("email", "student@any-university.example");
  await h.submit();
  assert.deepEqual(calls[0], { email: "student@any-university.example", options: { shouldCreateUser: true } });
  assert.match(h.text(), /验证码已发送/);
  await h.submit();
  assert.equal(calls.length, 1);
  h.input("otp", "123456");
  await h.submit();
  assert.deepEqual(calls[1], { email: "student@any-university.example", token: "123456", type: "email" });
  assert.deepEqual(h.navigation, ["/", "refresh"]);
  h.input("email", "another@example.org");
  assert.match(h.text(), /获取验证码/);
  assert.doesNotMatch(h.text(), /验证码已发送/);
});

test("OTP failure/busy states are safe and do not create a false session", async () => {
  let finish;
  let count = 0;
  const h = componentHarness("components/auth/LoginForm.tsx", { auth: {
    signInWithOtp: () => { count++; return new Promise((resolve) => { finish = resolve; }); },
  } });
  h.input("email", "a@example.org");
  await h.submit();
  assert.match(h.text(), /正在发送/);
  assert.equal(h.find((n) => n.type === "button" && n.props.type === "submit").props.disabled, true);
  await h.submit();
  assert.equal(count, 1);
  finish({ error: new Error("sensitive upstream detail") });
  await new Promise(setImmediate);
  h.render();
  assert.match(h.text(), /未能发送/);
  assert.doesNotMatch(h.text(), /sensitive|验证码已发送/);
  assert.deepEqual(h.navigation, []);
  const invalid = componentHarness("components/auth/LoginForm.tsx", { auth: {
    signInWithOtp: async () => ({ error: null }),
    verifyOtp: async () => ({ data: { session: null }, error: new Error("private") }),
  } });
  invalid.input("email", "a@example.org"); await invalid.submit();
  invalid.input("otp", "123456"); await invalid.submit();
  assert.match(invalid.text(), /无效或已过期/);
  assert.doesNotMatch(invalid.text(), /private/);
  assert.deepEqual(invalid.navigation, []);
});

test("Google uses same-origin PKCE callback; missing config remains a usable guest page", async () => {
  let args;
  const h = componentHarness("components/auth/LoginForm.tsx", { auth: {
    signInWithOAuth: async (value) => { args = value; return { error: new Error("provider secret") }; },
  } });
  await h.click("使用 Google 登录");
  assert.deepEqual(args, { provider: "google", options: {
    redirectTo: "http://localhost:3000/auth/callback",
    scopes: "https://www.googleapis.com/auth/userinfo.email",
  } });
  assert.match(h.text(), /未能启动/);
  assert.doesNotMatch(h.text(), /provider secret/);
  const guest = componentHarness("components/auth/LoginForm.tsx", { configured: false, props: { callbackError: true } });
  assert.match(guest.text(), /登录未完成/);
  await guest.submit();
  assert.match(guest.text(), /有效的邮箱/);
  guest.input("email", "a@example.org"); await guest.submit();
  assert.match(guest.text(), /尚未配置/);
  assert.match(guest.text(), /返回首页/);
});

test("Auth subscription drives three UI states and logout returns guest without reload", async () => {
  let onChange;
  let unsubscribed = false;
  const provider = componentHarness("components/auth/AuthProvider.tsx", { auth: {
    onAuthStateChange(callback) { onChange = callback; return { data: { subscription: { unsubscribe() { unsubscribed = true; } } } }; },
  } });
  assert.equal(provider.render().props.value, "loading");
  const cleanup = provider.effects[0]();
  onChange("INITIAL_SESSION", null);
  assert.equal(provider.render().props.value, "guest");
  onChange("SIGNED_IN", { user: { id: "test" } });
  assert.equal(provider.render().props.value, "authenticated");
  const header = componentHarness("components/auth/AuthControls.tsx", { status: "authenticated", auth: {
    async signOut(options) { assert.deepEqual(options, { scope: "local" }); onChange("SIGNED_OUT", null); header.state.status = "guest"; return { error: null }; },
  } });
  assert.match(header.text(), /退出/);
  await header.click("退出");
  assert.equal(provider.render().props.value, "guest");
  assert.equal(header.text(), "登录");
  assert.deepEqual(header.navigation, ["refresh"]);
  cleanup(); assert.equal(unsubscribed, true);
  const failure = componentHarness("components/auth/AuthControls.tsx", { status: "authenticated", auth: {
    signOut: async () => ({ error: new Error("private") }),
  } });
  await failure.click("退出");
  assert.match(failure.text(), /退出未成功/);
  assert.doesNotMatch(failure.text(), /private/);
});

test("OAuth callback fails closed, hides upstream errors, ignores open redirects", async () => {
  let result = { error: null };
  let received;
  const { GET } = load("app/auth/callback/route.ts", {
    "@/lib/supabase/server": { createClient: async () => ({ auth: { exchangeCodeForSession: async (code) => { received = code; return result; } } }) },
  });
  const response = await GET(new Request("http://localhost:3000/auth/callback?code=code&next=https://evil.example"));
  assert.equal(received, "code");
  assert.equal(response.headers.get("location"), "http://localhost:3000/");
  assert.match(response.headers.get("cache-control"), /no-store/);
  const local = await GET(new Request("http://localhost:3000/auth/callback?code=code", { headers: { host: "127.0.0.1:3000" } }));
  assert.equal(local.headers.get("location"), "http://127.0.0.1:3000/");
  const changedHost = await GET(new Request("https://app.example/auth/callback?code=code", { headers: { host: "elsewhere.example" } }));
  assert.equal(changedHost.headers.get("location"), "https://app.example/");
  result = { error: new Error("private-token") };
  for (const query of ["?code=bad", "", "?error=private-token&error_description=secret"]) {
    const response = await GET(new Request(`http://localhost:3000/auth/callback${query}`));
    assert.equal(response.headers.get("location"), "http://localhost:3000/login?error=callback");
    assert.doesNotMatch(await response.text(), /private-token|secret/);
  }
});

test("OAuth callback has no temporary diagnostic logging", () => {
  const source = read("app/auth/callback/route.ts");
  assert.doesNotMatch(source, /console\.|diagnostic|cookieParts|safeText/);
});

test("Proxy refresh forwards cookies and prevents caching; analyze is outside its matcher", async () => {
  const { NextRequest } = require("next/server");
  const { proxy, config } = load("proxy.ts", {
    "@/lib/supabase/config": { getSupabaseConfig: () => ({ url: "test", key: "test" }) },
    "@supabase/ssr": { createServerClient: (_url, _key, options) => ({ auth: { getClaims: async () => {
      options.cookies.setAll([{ name: "sb-test", value: "refreshed", options: { path: "/" } }], { "Cache-Control": "private, no-store", Pragma: "no-cache" });
      return { data: { claims: {} } };
    } } }) },
  });
  assert.deepEqual(config.matcher, ["/", "/login", "/auth/:path*", "/history/:path*"]);
  const request = new NextRequest("http://localhost:3000/");
  const response = await proxy(request);
  assert.equal(request.cookies.get("sb-test").value, "refreshed");
  assert.equal(response.cookies.get("sb-test").value, "refreshed");
  assert.match(response.headers.get("cache-control"), /no-store/);
  assert.equal(response.headers.get("pragma"), "no-cache");
  assert.equal(response.headers.get("location"), null);
});

test("Migration specifies own-row SELECT/INSERT/DELETE and denies UPDATE and anonymous access", () => {
  const sql = read("supabase/migrations/202609170001_create_analysis_history.sql").replace(/--[^\n]*/g, "");
  assert.match(sql, /enable row level security/i);
  assert.match(sql, /references auth\.users\(id\) on delete cascade/i);
  assert.match(sql, /revoke all on table public\.analysis_history from public, anon, authenticated/i);
  assert.match(sql, /grant select, insert, delete on table public\.analysis_history to authenticated/i);
  assert.match(sql, /for select to authenticated using \(\(select auth\.uid\(\)\) = user_id\)/i);
  assert.match(sql, /for insert to authenticated with check \(\(select auth\.uid\(\)\) = user_id\)/i);
  assert.match(sql, /for delete to authenticated using \(\(select auth\.uid\(\)\) = user_id\)/i);
  assert.equal((sql.match(/create policy/gi) ?? []).length, 3);
  assert.doesNotMatch(sql, /for update|grant[^;]*\bupdate\b|to anon\b/i);
});
