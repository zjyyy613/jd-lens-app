"use client";

import { useAuthStatus, useAuthUserId } from "@/components/auth/AuthProvider";
import { getSupabaseConfig } from "@/lib/supabase/config";
import JdLensDemo from "./JdLensDemo";

export default function Workspace({ modelAvailable }: { modelAvailable: boolean }) {
  // Account changes discard any previous owner's unsaved local form and pending request.
  const userId = useAuthUserId();
  const status = useAuthStatus();
  const authAvailable = !!getSupabaseConfig();
  if (authAvailable && status === "loading") {
    return <main className="page-shell"><p role="status">正在确认登录状态…</p></main>;
  }
  return <JdLensDemo key={userId ?? "guest"} modelAvailable={modelAvailable} authAvailable={authAvailable} />;
}
