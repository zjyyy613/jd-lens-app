// JSON Schema mirrors the frozen AnalysisResult in types.ts.
const text = { type: "string" } as const;
const nullableText = { type: ["string", "null"] } as const;
const basis = { type: "string", enum: ["explicit", "inferred"] } as const;
const relatedIds = { type: "array", items: text } as const;
const statement = {
  type: "object",
  additionalProperties: false,
  required: ["text", "basis"],
  properties: { text, basis },
} as const;

export const analysisSchema = {
  type: "object",
  additionalProperties: false,
  required: ["job", "requirements", "gaps", "recommendation"],
  properties: {
    job: {
      type: "object",
      additionalProperties: false,
      required: ["title", "company", "location", "core_mission", "main_responsibilities", "evaluation_focus"],
      properties: {
        title: nullableText,
        company: nullableText,
        location: nullableText,
        core_mission: text,
        main_responsibilities: { type: "array", items: statement },
        evaluation_focus: { type: "array", items: statement },
      },
    },
    requirements: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "requirement", "type", "basis", "jd_evidence", "candidate_status", "candidate_evidence", "assessment"],
        properties: {
          id: text,
          requirement: text,
          type: { type: "string", enum: ["hard_gate", "must_have", "nice_to_have"] },
          basis,
          jd_evidence: text,
          candidate_status: { type: "string", enum: ["met", "partial", "not_met", "unknown"] },
          candidate_evidence: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["text", "type"],
              properties: { text, type: { type: "string", enum: ["direct", "transferable"] } },
            },
          },
          assessment: text,
        },
      },
    },
    gaps: {
      type: "array",
      maxItems: 5,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["gap", "gap_type", "related_requirement_ids", "importance", "assessment"],
        properties: {
          gap: text,
          gap_type: { type: "string", enum: ["eligibility", "capability", "evidence", "information"] },
          related_requirement_ids: relatedIds,
          importance: { type: "string", enum: ["blocking", "important", "minor"] },
          assessment: text,
        },
      },
    },
    recommendation: {
      type: "object",
      additionalProperties: false,
      required: ["verdict", "summary", "key_reasons", "pre_apply_actions"],
      properties: {
        verdict: { type: "string", enum: ["建议投递", "有条件投递", "暂不建议投递"] },
        summary: text,
        key_reasons: {
          type: "array",
          minItems: 2,
          maxItems: 4,
          items: {
            type: "object",
            additionalProperties: false,
            required: ["reason", "related_requirement_ids"],
            properties: { reason: text, related_requirement_ids: relatedIds },
          },
        },
        pre_apply_actions: {
          type: "array",
          maxItems: 3,
          items: {
            type: "object",
            additionalProperties: false,
            required: ["action", "why", "related_requirement_ids"],
            properties: { action: text, why: text, related_requirement_ids: relatedIds },
          },
        },
      },
    },
  },
} as const;
