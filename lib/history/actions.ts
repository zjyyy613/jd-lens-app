"use server";

import { createClient } from "@/lib/supabase/server";
import { validateGeneratedAnalysis } from "@/lib/jd-lens/validate-analysis";
import { revalidatePath } from "next/cache";

export async function saveAnalysisHistory(jd: unknown, background: unknown, result: unknown, expectedUserId?: string): Promise<boolean> {
  // Server Functions are public endpoints: never trust identity or JSON from the browser.
  if (typeof jd !== "string" || !jd.trim() || jd.trim().length > 15000
    || typeof background !== "string" || !background.trim() || background.trim().length > 10000
    || !validateGeneratedAnalysis(result, jd)) return false;
  try {
    const supabase = await createClient();
    if (!supabase) return false;
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user || (expectedUserId !== undefined && user.id !== expectedUserId)) return false;
    const { error } = await supabase.from("analysis_history").insert({
      user_id: user.id,
      job_title: result.job.title,
      company: result.job.company,
      verdict: result.recommendation.verdict,
      jd_text: jd,
      candidate_background: background,
      analysis_result: result,
      // id and created_at use database defaults. No retry or upsert.
    });
    if (error) return false;
  } catch {
    return false;
  }
  // A cache refresh failure must not turn an already committed INSERT into a retry.
  try { revalidatePath("/history"); } catch { /* next visit reads fresh data */ }
  return true;
}

export async function deleteAnalysisHistory(id: unknown): Promise<boolean> {
  if (typeof id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return false;
  try {
    const supabase = await createClient();
    if (!supabase) return false;
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return false;
    // RLS can silently filter all rows. Only acknowledge an actual deletion.
    const { data, error } = await supabase.from("analysis_history")
      .delete().eq("user_id", user.id).eq("id", id).select("id").maybeSingle();
    if (error || data?.id !== id.toLowerCase()) return false;
  } catch {
    return false;
  }
  try {
    revalidatePath("/history");
    revalidatePath(`/history/${id.toLowerCase()}`);
  } catch { /* The delete has already committed. */ }
  return true;
}
