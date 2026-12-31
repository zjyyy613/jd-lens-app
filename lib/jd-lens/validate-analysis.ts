import type { AnalysisResult, Evidence, Gap, Requirement, RequirementBasis } from "./types";

function hasFields(value: unknown, fields: readonly string[]): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    && Object.keys(value).length === fields.length
    && fields.every((field) => Object.hasOwn(value, field));
}

function isText(value: unknown): value is string {
  return typeof value === "string";
}

function isNullableText(value: unknown): value is string | null {
  return value === null || isText(value);
}

function isOneOf<T extends string>(value: unknown, choices: readonly T[]): value is T {
  return isText(value) && choices.includes(value as T);
}

function isArrayOf<T>(value: unknown, check: (item: unknown) => item is T): value is T[] {
  return Array.isArray(value) && value.every(check);
}

function isBasis(value: unknown): value is RequirementBasis {
  return isOneOf(value, ["explicit", "inferred"]);
}

function isStatement(value: unknown): value is { text: string; basis: RequirementBasis } {
  return hasFields(value, ["text", "basis"]) && isText(value.text) && isBasis(value.basis);
}

function isEvidence(value: unknown): value is Evidence {
  return hasFields(value, ["text", "type"]) && isText(value.text)
    && isOneOf(value.type, ["direct", "transferable"]);
}

function isRequirement(value: unknown): value is Requirement {
  return hasFields(value, ["id", "requirement", "type", "basis", "jd_evidence", "candidate_status", "candidate_evidence", "assessment"])
    && isText(value.id) && value.id.trim().length > 0
    && isText(value.requirement)
    && isOneOf(value.type, ["hard_gate", "must_have", "nice_to_have"])
    && isBasis(value.basis)
    && isText(value.jd_evidence)
    && isOneOf(value.candidate_status, ["met", "partial", "not_met", "unknown"])
    && isArrayOf(value.candidate_evidence, isEvidence)
    && isText(value.assessment);
}

function isGap(value: unknown): value is Gap {
  return hasFields(value, ["gap", "gap_type", "related_requirement_ids", "importance", "assessment"])
    && isText(value.gap)
    && isOneOf(value.gap_type, ["eligibility", "capability", "evidence", "information"])
    && isArrayOf(value.related_requirement_ids, isText)
    && isOneOf(value.importance, ["blocking", "important", "minor"])
    && isText(value.assessment);
}

function isReason(value: unknown): value is AnalysisResult["recommendation"]["key_reasons"][number] {
  return hasFields(value, ["reason", "related_requirement_ids"])
    && isText(value.reason) && isArrayOf(value.related_requirement_ids, isText);
}

function isAction(value: unknown): value is AnalysisResult["recommendation"]["pre_apply_actions"][number] {
  return hasFields(value, ["action", "why", "related_requirement_ids"])
    && isText(value.action) && isText(value.why) && isArrayOf(value.related_requirement_ids, isText);
}

// Validate the full contract. Never coerce, repair, or return a partial result.
export function validateAnalysis(value: unknown): value is AnalysisResult {
  if (!hasFields(value, ["job", "requirements", "gaps", "recommendation"])) return false;
  const { job, requirements, gaps, recommendation } = value;
  if (!hasFields(job, ["title", "company", "location", "core_mission", "main_responsibilities", "evaluation_focus"])
    || !isNullableText(job.title) || !isNullableText(job.company) || !isNullableText(job.location)
    || !isText(job.core_mission)
    || !isArrayOf(job.main_responsibilities, isStatement)
    || !isArrayOf(job.evaluation_focus, isStatement)
    || !isArrayOf(requirements, isRequirement)
    || !isArrayOf(gaps, isGap) || gaps.length > 5
    || !hasFields(recommendation, ["verdict", "summary", "key_reasons", "pre_apply_actions"])
    || !isOneOf(recommendation.verdict, ["建议投递", "有条件投递", "暂不建议投递"])
    || !isText(recommendation.summary)
    || !isArrayOf(recommendation.key_reasons, isReason)
    || recommendation.key_reasons.length < 2 || recommendation.key_reasons.length > 4
    || !isArrayOf(recommendation.pre_apply_actions, isAction)
    || recommendation.pre_apply_actions.length > 3) return false;

  const ids = new Set(requirements.map((requirement) => requirement.id));
  return ids.size === requirements.length
    && [...gaps, ...recommendation.key_reasons, ...recommendation.pre_apply_actions]
      .every((item) => item.related_requirement_ids.every((id) => ids.has(id)));
}

// Compare contiguous excerpts, preserving meaningful punctuation (C++, 3.5, 3-5).
function normalizeSource(text: string) {
  return text.replace(/[！-～]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/。/g, ".").replace(/[“”]/g, '"').replace(/[‘’]/g, "'")
    .replace(/\s+/g, " ").replace(/(?<![a-zA-Z0-9]) | (?![a-zA-Z0-9])/g, "");
}

function containsExcerpt(source: string, evidence: string) {
  const quote = normalizeSource(evidence).replace(/^["'「『]+|["'」』.,;:!?、]+$/g, "");
  if (!/[\p{L}\p{N}]/u.test(quote)) return false;
  for (let i = source.indexOf(quote); i !== -1; i = source.indexOf(quote, i + 1)) {
    const end = i + quote.length;
    // Reject truncated skill names and numbers even when the substring exists.
    if (/^[a-zA-Z0-9]/.test(quote) && /[a-zA-Z0-9]/.test(source.charAt(i - 1))) continue;
    if (/[a-zA-Z0-9]$/.test(quote) && /[a-zA-Z0-9+#]/.test(source.charAt(end))) continue;
    if (/^\d/.test(quote) && /\d\./.test(source.slice(Math.max(0, i - 2), i))) continue;
    if (/\d$/.test(quote) && /\.\d/.test(source.slice(end, end + 2))) continue;
    return true;
  }
  return false;
}

// Apply cross-field checks only to new output. Saved reports keep their original contract.
export function validateGeneratedAnalysis(value: unknown, jd?: string): value is AnalysisResult {
  if (!validateAnalysis(value)) return false;
  const source = jd === undefined ? undefined : normalizeSource(jd);
  const { requirements, gaps, recommendation } = value;
  const core = new Map<string, Requirement>();
  for (const item of requirements) {
    if (!item.requirement.trim() || !item.jd_evidence.trim() || !item.assessment.trim()
      || (source !== undefined && !containsExcerpt(source, item.jd_evidence))
      || item.candidate_evidence.some((evidence) => !evidence.text.trim())
      || (item.candidate_status !== "unknown" && !item.candidate_evidence.length)) return false;
    if (item.type === "hard_gate" && (item.basis !== "explicit"
      || (recommendation.verdict === "建议投递" && item.candidate_status !== "met"))) return false;
    if (item.type !== "nice_to_have") core.set(item.id, item);
  }

  if (recommendation.verdict === "暂不建议投递" && !recommendation.key_reasons.some((reason) =>
    reason.related_requirement_ids.some((id) => {
      const status = core.get(id)?.candidate_status;
      return status === "not_met" || status === "partial";
    }))) return false;

  for (const gap of gaps) {
    if (!gap.gap.trim() || !gap.assessment.trim()) return false;
    if (recommendation.verdict === "建议投递" && gap.importance === "blocking" && gap.gap_type === "capability") return false;
    const supported = gap.related_requirement_ids.some((id) => {
      const item = core.get(id);
      if (!item) return false;
      if (gap.gap_type === "eligibility") return item.type === "hard_gate" && item.candidate_status === "not_met";
      if (gap.gap_type === "capability") return item.candidate_status === "partial" || item.candidate_status === "not_met";
      return true;
    });
    if (!supported) return false;
  }
  return requirements.length > 0 && !!recommendation.summary.trim()
    && recommendation.key_reasons.every(({ reason }) => !!reason.trim())
    && recommendation.pre_apply_actions.every(({ action, why, related_requirement_ids }) =>
      !!action.trim() && !!why.trim() && related_requirement_ids.some((id) => core.has(id)));
}
