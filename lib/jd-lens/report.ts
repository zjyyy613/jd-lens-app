import type { AnalysisResult, CandidateStatus, EvidenceType, GapImportance, GapType, RequirementType } from "./types";

export const requirementLabels: Record<RequirementType, string> = {
  hard_gate: "硬性门槛", must_have: "核心能力", nice_to_have: "加分条件",
};
export const statusLabels: Record<CandidateStatus, string> = {
  met: "满足", partial: "部分满足", not_met: "未满足", unknown: "待确认",
};
export const evidenceLabels: Record<EvidenceType, string> = { direct: "直接证据", transferable: "可迁移证据" };
export const gapLabels: Record<GapType, string> = {
  eligibility: "资格问题", capability: "能力缺口", evidence: "证据不足", information: "信息待补充",
};
export const importanceLabels: Record<GapImportance, string> = {
  blocking: "影响投递前提", important: "重点关注", minor: "次要关注",
};

export function actionText(result: AnalysisResult, completed: ReadonlySet<number>) {
  return result.recommendation.pre_apply_actions.map((item, index) =>
    `[${completed.has(index) ? "x" : " "}] ${item.action}\n    ${item.why}`
  ).join("\n\n");
}

// Only include rendered report data. Neither original input field belongs in the export.
export function reportText(result: AnalysisResult, completed: ReadonlySet<number>, sample = false) {
  const { job, requirements, recommendation, gaps } = result;
  const basis = (value: string) => value === "explicit" ? "JD 明确" : "职责推断";
  const refs = (ids: string[]) => ids.length
    ? "（见 " + ids.map((id) => "#" + (requirements.findIndex((item) => item.id === id) + 1)).join("、") + "）" : "";
  return [
    "JD Lens ｜ " + (sample ? "虚构示例报告" : "岗位分析报告"),
    [job.title ?? "未注明岗位", job.company, job.location].filter(Boolean).join(" · "),
    "", "【投递建议】" + recommendation.verdict, recommendation.summary,
    ...recommendation.key_reasons.map((item) => "• " + item.reason + refs(item.related_requirement_ids)),
    "", "【投递前清单】", actionText(result, completed) || "暂无关键行动。",
    "", "【岗位概览】", job.core_mission,
    ...job.main_responsibilities.map((item) => "职责 · " + basis(item.basis) + "  " + item.text),
    ...job.evaluation_focus.map((item) => "关注点 · " + basis(item.basis) + "  " + item.text),
    "", "【逐项核对】",
    ...requirements.flatMap((item, index) => [
      `#${index + 1}  ${requirementLabels[item.type]} · ${statusLabels[item.candidate_status]}  ${item.requirement}`,
      basis(item.basis) + "  " + item.jd_evidence,
      ...item.candidate_evidence.map((e) => evidenceLabels[e.type] + "  " + e.text),
      "判断  " + item.assessment, "",
    ]),
    "【关键缺口】",
    ...(gaps.length ? gaps.flatMap((item) => [
      gapLabels[item.gap_type] + " · " + importanceLabels[item.importance] + "  " + item.gap + refs(item.related_requirement_ids),
      item.assessment,
    ]) : ["暂无关键缺口。"]),
    "", "仅供决策参考。报告可能包含个人经历，分享前请核对并脱敏。",
  ].join("\n");
}
