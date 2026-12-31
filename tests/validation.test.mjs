import assert from "node:assert/strict";
import { test } from "node:test";
import { mockAnalysis } from "../lib/jd-lens/mock-analysis.ts";
import { validateAnalysis, validateGeneratedAnalysis } from "../lib/jd-lens/validate-analysis.ts";

function checkNewOutput(mutate, expected = false) {
  const result = structuredClone(mockAnalysis);
  mutate(result);
  assert.equal(validateAnalysis(result), true, "an existing report should remain readable");
  assert.equal(validateGeneratedAnalysis(result), expected);
}

test("new claims require concrete evidence, including counterevidence for exclusions", () => {
  for (const status of ["met", "partial", "not_met"]) {
    checkNewOutput(({ requirements }) => {
      const item = requirements.find((r) => r.type === "must_have");
      item.candidate_status = status;
      item.candidate_evidence = [];
    });
  }
  checkNewOutput(({ requirements }) => { requirements[0].jd_evidence = " "; });
  checkNewOutput(({ requirements }) => {
    requirements[0].candidate_evidence = [{ text: "  ", type: "direct" }];
  });
});

test("inferred gates and unconditional endorsements with unconfirmed eligibility fail", () => {
  checkNewOutput(({ requirements }) => { requirements[0].basis = "inferred"; });
  checkNewOutput(({ recommendation }) => { recommendation.verdict = "建议投递"; });
  for (const type of ["eligibility", "capability"]) {
    checkNewOutput(({ gaps }) => { gaps[0].gap_type = type; });
  }
});

test("preferences alone cannot justify gaps or actions, but mixed references are valid", () => {
  for (const kind of ["gap", "action"]) {
    for (const references of [[], ["r7"], ["r1", "r7"]]) {
      checkNewOutput(({ gaps, recommendation }) => {
        const item = kind === "gap" ? gaps[0] : recommendation.pre_apply_actions[0];
        item.related_requirement_ids = references;
      }, references.includes("r1"));
    }
  }
});

test("transferable proof can fully satisfy a requirement and actions can be empty", () => {
  checkNewOutput(({ requirements, recommendation, gaps }) => {
    const item = requirements.find((r) => r.type === "must_have");
    item.candidate_status = "met";
    item.candidate_evidence = [{ text: "将社会实践访谈记录整理成需求清单。", type: "transferable" }];
    requirements.splice(0, requirements.length, item);
    gaps.length = 0;
    recommendation.verdict = "建议投递";
    recommendation.pre_apply_actions = [];
    for (const reason of recommendation.key_reasons) reason.related_requirement_ids = [item.id];
  }, true);
});
