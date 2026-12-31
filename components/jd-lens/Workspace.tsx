"use client";

import { useAuthUserId } from "@/components/auth/AuthProvider";
import { getSupabaseConfig } from "@/lib/supabase/config";
import JdLensDemo from "./JdLensDemo";

export default function Workspace({ modelAvailable }: { modelAvailable: boolean }) {
  // Account changes discard any previous owner's unsaved local form and pending request.
  const userId = useAuthUserId();
  return <JdLensDemo key={userId ?? "guest"} modelAvailable={modelAvailable} authAvailable={!!getSupabaseConfig()} />;
}
