import assert from "node:assert/strict";
import { test } from "node:test";
import { exampleJd, mockAnalysis } from "../lib/jd-lens/mock-analysis.ts";
import { redactContacts } from "../lib/jd-lens/privacy.ts";
import { validateAnalysis, validateGeneratedAnalysis } from "../lib/jd-lens/validate-analysis.ts";

function checkNewOutput(mutate, expected = false) {
  const result = structuredClone(mockAnalysis);
  mutate(result);
  assert.equal(validateAnalysis(result), true, "an existing report should remain readable");
  assert.equal(validateGeneratedAnalysis(result, exampleJd), expected);
}

test("JD excerpts must be traceable, even for inferred requirements", () => {
  const jd = exampleJd + "\n熟悉Ｃ＋＋，\n每周至少 ３．５ 天。\n另需 SQL Server。";
  for (const [quote, expected] of [
    ["熟悉C++, 每周至少3.5天", true], ["“每周至少 3.5 天。”", true],
    ["SQL   Server", true], ["C++", true], ["C", false], ["熟悉C", false],
    ["每周至少35天", false], ["5 天", false], ["海外研究生学历", false], ["。", false],
    ["具备基础数据分析能力。另需 SQL Server。", false],
  ]) {
    const report = structuredClone(mockAnalysis);
    report.requirements[1].basis = "inferred";
    report.requirements[1].jd_evidence = quote;
    assert.ok(validateAnalysis(report));
    assert.equal(validateGeneratedAnalysis(report, jd), expected, quote);
  }
});

test("a blocking capability gap prevents an unconditional recommendation", () => {
  for (const importance of ["important", "blocking"]) {
    checkNewOutput(({ recommendation, requirements, gaps }) => {
      requirements[0].candidate_status = "met";
      requirements[0].candidate_evidence = [{ text: "每周到岗三天", type: "direct" }];
      gaps.splice(0, gaps.length, { ...gaps[2], gap_type: "capability", importance });
      recommendation.verdict = "建议投递";
    }, importance === "important");
  }
});

test("a negative recommendation needs a reason linked to a demonstrated core shortfall", () => {
  for (const ids of [[], ["r7"], ["r7", "r1", "r3"], ["r2", "r7"]]) {
    checkNewOutput(({ recommendation }) => {
      recommendation.verdict = "暂不建议投递";
      for (const reason of recommendation.key_reasons) reason.related_requirement_ids = ids;
    }, ids.includes("r2"));
  }
});

test("phone masking covers copied typography without rewriting unrelated resume text", () => {
  for (const mobile of ["138\u00a00000\u00a00000", "138‑0000‑0000", "１３８００００００００", "＋８６　１３８－００００－００００"]) {
    assert.equal(redactContacts(`Ｃ＋＋ 3.5 年，电话 ${mobile}。`), "Ｃ＋＋ 3.5 年，电话 【手机号已隐藏】。");
  }
  assert.equal(redactContacts("2026-08 １３８００００００００１"), "2026-08 １３８００００００００１");
});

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
