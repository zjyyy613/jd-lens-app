"use client";

import Link from "next/link";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { useAuthStatus } from "./AuthProvider";
import AuthControls from "./AuthControls";
import GuestLoginForm from "./GuestLoginForm";

export default function LoginForm({ callbackError }: { callbackError: boolean }) {
  const status = useAuthStatus();

  // Keep the email and verification code in the guest-only subtree.
  // Signing in from another tab unmounts it, even if this page stays open.
  return <section className="input-panel login-panel">
    {!getSupabaseConfig()
      ? <p role="status">此站点尚未配置登录服务，无法保存历史记录。你仍可返回首页进行本地核对。</p>
      : status === "loading" ? <p role="status">正在确认登录状态…</p>
      : status === "authenticated" ? <>
        <p role="status">你已登录 JD Lens。</p><AuthControls />
      </> : <>
        <p className="demo-note">微信、QQ 等内置浏览器中登录无响应时，请用系统浏览器打开。</p>
        <GuestLoginForm callbackError={callbackError} />
      </>}
    <Link href="/" className="auth-link auth-back">返回首页</Link>
  </section>;
}
