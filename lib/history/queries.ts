import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { validateAnalysis } from "@/lib/jd-lens/validate-analysis";
import type { AnalysisResult, Verdict } from "@/lib/jd-lens/types";

export interface HistorySummary {
  id: string;
  user_id: string;
  job_title: string | null;
  company: string | null;
  verdict: Verdict;
  created_at: string;
}

async function historySession() {
  try {
    const supabase = await createClient();
    if (!supabase) return null;
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return null;
    return { supabase, user };
  } catch { return null; }
}

export async function getHistoryList(): Promise<HistorySummary[] | null> {
  const session = await historySession();
  if (!session) redirect("/login");
  try {
    const { data, error } = await session.supabase.from("analysis_history")
      .select("id, user_id, job_title, company, verdict, created_at")
      .eq("user_id", session.user.id).order("created_at", { ascending: false });
    if (error || !data || data.some((record) => record.user_id !== session.user.id)) return null;
    return data as HistorySummary[];
  } catch { return null; }
}

export async function getHistoryDetail(id: string): Promise<(HistorySummary & { analysis_result: AnalysisResult; jd_text: string; candidate_background: string }) | null> {
  const session = await historySession();
  if (!session) redirect("/login");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return null;
  try {
    const { data, error } = await session.supabase.from("analysis_history")
      .select("id, user_id, job_title, company, verdict, created_at, analysis_result, jd_text, candidate_background")
      .eq("user_id", session.user.id).eq("id", id).maybeSingle();
    if (error || !data || data.user_id !== session.user.id || !validateAnalysis(data.analysis_result)
      || typeof data.jd_text !== "string" || typeof data.candidate_background !== "string") return null;
    return data as HistorySummary & { analysis_result: AnalysisResult; jd_text: string; candidate_background: string };
  } catch { return null; }
}

const historyTime = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

export function formatHistoryTime(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? historyTime.format(date) : "时间未知";
}
