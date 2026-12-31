export type RequirementType = "hard_gate" | "must_have" | "nice_to_have";
export type RequirementBasis = "explicit" | "inferred";
export type CandidateStatus = "met" | "partial" | "not_met" | "unknown";
export type EvidenceType = "direct" | "transferable";
export type GapType = "eligibility" | "capability" | "evidence" | "information";
export type GapImportance = "blocking" | "important" | "minor";
export type Verdict = "建议投递" | "有条件投递" | "暂不建议投递";

export interface Evidence {
  text: string;
  type: EvidenceType;
}

export interface Requirement {
  id: string;
  requirement: string;
  type: RequirementType;
  basis: RequirementBasis;
  jd_evidence: string;
  candidate_status: CandidateStatus;
  candidate_evidence: Evidence[];
  assessment: string;
}

export interface Gap {
  gap: string;
  gap_type: GapType;
  related_requirement_ids: string[];
  importance: GapImportance;
  assessment: string;
}

export interface AnalysisResult {
  job: {
    title: string | null;
    company: string | null;
    location: string | null;
    core_mission: string;
    main_responsibilities: { text: string; basis: RequirementBasis }[];
    evaluation_focus: { text: string; basis: RequirementBasis }[];
  };
  requirements: Requirement[];
  gaps: Gap[];
  recommendation: {
    verdict: Verdict;
    summary: string;
    key_reasons: { reason: string; related_requirement_ids: string[] }[];
    pre_apply_actions: {
      action: string;
      why: string;
      related_requirement_ids: string[];
    }[];
  };
}
