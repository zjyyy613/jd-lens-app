"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAuthStatus } from "./AuthProvider";

export default function AuthControls() {
  const status = useAuthStatus();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function signOut() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const supabase = createClient();
      if (!supabase) throw new Error("unavailable");
      const { error } = await supabase.auth.signOut({ scope: "local" });
      if (error) throw error;
      router.refresh();
    } catch {
      setError("退出未成功，请重试。");
    } finally { setBusy(false); }
  }

  return <div className="auth-controls">
    {status === "loading" ? <span className="muted" role="status">正在确认登录状态…</span>
      : status === "guest" ? <Link href="/login" className="auth-link">登录</Link>
      : <><Link href="/history" className="header-action history-link" prefetch={false}>历史记录</Link><button className="header-action" onClick={signOut} disabled={busy}>{busy ? "正在退出…" : "退出"}</button></>}
    {error && <p className="error" role="alert">{error}</p>}
  </div>;
}
