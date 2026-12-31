"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { useAuthStatus } from "./AuthProvider";
import AuthControls from "./AuthControls";

export default function LoginForm({ callbackError }: { callbackError: boolean }) {
  const router = useRouter();
  const status = useAuthStatus();
  const configured = !!getSupabaseConfig();
  const [email, setEmail] = useState("");
  const [sentEmail, setSentEmail] = useState("");
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState<"google" | "send" | "verify" | null>(null);
  const inFlight = useRef(false);
  const [error, setError] = useState(callbackError ? "登录未完成，请重新尝试。" : "");

  async function run(action: "google" | "send" | "verify") {
    if (inFlight.current) return;
    setError("");
    const address = email.trim();
    if (action === "send" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      setError("请填写有效的邮箱地址。");
      return;
    }
    if (action === "verify" && !/^\d{6}$/.test(token.trim())) {
      setError("请填写邮件中的 6 位验证码。");
      return;
    }
    inFlight.current = true;
    setBusy(action);
    try {
      const supabase = createClient();
      if (!supabase) { setError("登录服务尚未配置，你仍可返回首页分析岗位。"); return; }
      if (action === "google") {
        const { error } = await supabase.auth.signInWithOAuth({
          provider: "google", options: {
            redirectTo: `${window.location.origin}/auth/callback`,
            scopes: "https://www.googleapis.com/auth/userinfo.email",
          },
        });
        if (error) throw error;
      } else if (action === "send") {
        const { error } = await supabase.auth.signInWithOtp({ email: address, options: { shouldCreateUser: true } });
        if (error) throw error;
        setSentEmail(address);
        setToken("");
      } else {
        const { data, error } = await supabase.auth.verifyOtp({ email: sentEmail, token: token.trim(), type: "email" });
        if (error || !data.session) throw new Error("verification failed");
        router.replace("/");
        router.refresh();
      }
    } catch {
      setError(action === "verify" ? "验证码无效或已过期，请检查或重新获取。"
        : action === "send" ? "验证码未能发送，请稍后重试。" : "Google 登录未能启动，请重试。");
    } finally { inFlight.current = false; setBusy(null); }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(sentEmail ? "verify" : "send");
  }

  return <section className="input-panel login-panel">
    {status === "authenticated" ? <>
      <p role="status">你已登录 JD Lens。</p><AuthControls />
    </> : <>
      {!configured && <p className="muted">登录服务尚未配置，你仍可使用游客分析。</p>}
      <button type="button" className="auth-secondary auth-wide" onClick={() => void run("google")} disabled={!!busy || !configured}>
        {busy === "google" ? "正在前往 Google…" : "使用 Google 登录"}
      </button>
      <p className="auth-divider">或使用邮箱验证码</p>
      <form onSubmit={submit} noValidate aria-busy={!!busy}>
        <label htmlFor="email">邮箱</label>
        <input id="email" type="email" autoComplete="email" value={email} readOnly={!!busy} onChange={(event) => {
          setEmail(event.target.value); setSentEmail(""); setToken(""); setError("");
        }} placeholder="输入你的邮箱地址" aria-describedby={error ? "login-error" : undefined} />
        {sentEmail && <div className="otp-field">
          <p className="muted" role="status">验证码已发送至 {sentEmail}，请检查收件箱。</p>
          <label htmlFor="otp">验证码</label>
          <input id="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={token} readOnly={!!busy} onChange={(event) => setToken(event.target.value)} aria-describedby={error ? "login-error" : undefined} />
        </div>}
        <button className="auth-wide" type="submit" disabled={!!busy}>
          {busy === "send" ? "正在发送…" : busy === "verify" ? "正在验证…" : sentEmail ? "验证登录" : "获取验证码"}
        </button>
        {sentEmail && <button className="auth-secondary auth-wide" type="button" disabled={!!busy} onClick={() => void run("send")}>重新获取验证码</button>}
      </form>
    </>}
    {error && <p id="login-error" className="error" role="alert">{error}</p>}
    <Link href="/" className="auth-link auth-back">返回首页，继续分析</Link>
  </section>;
}
