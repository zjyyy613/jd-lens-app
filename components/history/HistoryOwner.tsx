"use client";

import type { ReactNode } from "react";
import { useAuthStatus, useAuthUserId } from "@/components/auth/AuthProvider";

// A cached page can outlive a session, including sign-out in another tab.
// Server-side ownership checks and RLS remain the authorization boundary.
export default function HistoryOwner({ ownerId, children }: { ownerId: string; children: ReactNode }) {
  const status = useAuthStatus();
  const userId = useAuthUserId();
  if (status === "loading") return <p role="status">正在确认登录状态…</p>;
  if (status !== "authenticated" || !userId || userId !== ownerId) {
    return <p role="alert">登录状态已变化，原记录已隐藏。<button type="button" className="auth-secondary" onClick={() => window.location.replace("/history")}>重新打开历史记录</button></p>;
  }
  return children;
}
