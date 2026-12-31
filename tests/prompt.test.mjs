import assert from "node:assert/strict";
import { test } from "node:test";
import { systemPrompt } from "../lib/jd-lens/system-prompt.ts";

// Prompt contract checks only; these do not claim to verify live model behavior.
test("Prompt permits direct semantic conflicts, including broader-category exclusion", () => {
  assert.match(systemPrompt, /不能只做逐字匹配.*语义蕴含与语义冲突/);
  assert.match(systemPrompt, /明确否定一个较宽泛类别.*明显子类别、同类表达.*判 not_met/);
  assert.doesNotMatch(systemPrompt, /不得依据相邻类别、上位\/下位类别/);
  for (const [candidate, requirement] of [
    ["不是计算机相关专业", "计算机、软件相关专业"],
    ["本科生", "在读硕士"],
    ["没有工作许可", "必须具备当地工作许可"],
  ]) {
    const example = systemPrompt.split("\n").find((line) => line.startsWith("例如：") && line.includes(`“${candidate}”`) && line.includes(`“${requirement}”`));
    assert.ok(example, `missing semantic conflict example: ${candidate}`);
    assert.match(example, /应判 not_met/);
  }
});

test("Prompt preserves unknown for ambiguity, missing evidence and narrow-category exclusions", () => {
  assert.match(systemPrompt, /类别关系存在真实歧义时，继续使用 unknown/);
  assert.match(systemPrompt, /未提及、缺少证据均不等于 not_met/);
  assert.match(systemPrompt, /不得根据常识脑补候选人的专业、技能或资格/);
  assert.match(systemPrompt, /未排除完整 requirement，必须使用 unknown/);
  assert.match(systemPrompt, /不能排除自动化、数学、统计学等其他专业.*必须为 unknown/);
  assert.match(systemPrompt, /不能排除其他互联网实习，必须为 unknown/);
  assert.match(systemPrompt, /没有提供 SQL 使用经历.*应保留 unknown/);
  assert.match(systemPrompt, /“只否定了某个更窄类别”.*不得自动扩大为对更宽泛 requirement 的否定/);
});

test("Prompt retains transferable evidence and Nice-to-have verdict boundaries", () => {
  assert.match(systemPrompt, /直接证据和可迁移证据都可能达到 met/);
  assert.match(systemPrompt, /不要因为 transferable 就自动判为 partial/);
  assert.match(systemPrompt, /Nice-to-have 缺失：\s*不得单独导致“暂不建议投递”/);
  assert.match(systemPrompt, /关键理由必须关联明确未满足或仅部分满足的硬门槛或核心能力/);
  assert.match(systemPrompt, /阻断投递的能力缺口.*不得输出“建议投递”/);
  assert.match(systemPrompt, /jd_evidence 必须逐字摘录.*连续 JD 原文.*保留原语言、数字、符号和限定条件/);
});
