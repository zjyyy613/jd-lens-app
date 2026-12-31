import assert from "node:assert/strict";
import { test } from "node:test";
import { createReview, planReview, reviewHint, reviewSummary, reviewText } from "../lib/jd-lens/manual-review.ts";

test("local prompts distinguish preferences, evidence and mixed attendance requirements", () => {
  assert.match(reviewHint("有产品实习经历优先"), /加分/);
  assert.match(reviewHint("每周至少到岗 3 天"), /通勤/);
  assert.match(reviewHint("每周至少 3 天，5 天优先"), /分开/);
  assert.match(reviewHint("每周 3 天，5 天优先"), /分开/);
  assert.match(reviewHint("整理用户反馈"), /问过谁/);
  assert.match(reviewHint("熟悉数据分析"), /数据.*结论/);
  assert.match(reviewHint("有跨部门合作经历"), /哪一步/);
  assert.equal(reviewHint("安排需求优先级"), "");
  for (const duty of ["负责优先响应用户反馈", "负责工单处理，紧急需求优先", "用户体验优先", "优先解决客户投诉"]) {
    assert.doesNotMatch(reviewHint(duty), /加分/);
  }
  assert.match(reviewHint("有数据分析经验者优先"), /加分/);
  assert.match(reviewHint("每周能到岗五天优先"), /加分/);
  assert.match(reviewHint("熟悉 Excel 是加分项"), /加分/);
  assert.equal(reviewHint("五险一金"), "");
  assert.match(reviewHint("实习经历不是必须"), /放宽/);
  assert.match(reviewHint("Experience preferred but not required"), /放宽/);
});

test("leading year and month alternatives survive review and export", () => {
  const lines = ["24、25 届毕业生均可", "3、 4 月均可到岗", "3、４ 月入职", "1、2 线城市出差"];
  const items = createReview(lines.join("\n") + "\n1、熟悉 Excel\n2) 负责社群");
  assert.deepEqual(items.map((i) => i.text), [...lines, "熟悉 Excel", "负责社群"]);
  for (const line of lines) assert.ok(reviewText(items).includes(line));
});

test("splitting keeps alternatives, versions and schedules intact without guessing a category", () => {
  const items = createReview("1. C++ 或 Python 3.11；\r\n• C++ 或 Python 3.11。每周 3 天，5 天优先; 3.5 个月\n- .NET");
  assert.deepEqual(items.map((item) => item.text), ["C++ 或 Python 3.11", "每周 3 天，5 天优先", "3.5 个月", ".NET"]);
  assert.ok(items.every((item) => item.category === "未分类" && item.status === "待确认" && !item.note));
  assert.deepEqual(createReview("  ；。\r\n•\n-   ;"), []);
});

test("only the user's selections determine unresolved gates and missing core notes", () => {
  const items = createReview("学历；出勤；数据；沟通；专业；福利；英语");
  items[0].category = "硬门槛";
  items[1].category = "硬门槛";
  items[1].status = "满足";
  items[2].category = "核心能力";
  items[2].status = "部分满足";
  items[3].category = "核心能力";
  items[3].note = "整理过访谈记录";
  items[4].category = "加分项";
  items[4].status = "未满足";
  items[5].category = "忽略";
  assert.deepEqual(reviewSummary(items), { included: 6, ignored: 1, pending: 1, unresolved: 1, needsEvidence: 1 });
});

test("export prioritizes gates, preserves notes across pages and excludes ignored notes", () => {
  const items = createReview("待遇；专业；工具；课程；英语；地点；资格");
  items[0].category = "忽略";
  items[0].note = "不要导出";
  items[1].category = "加分项";
  items[6].category = "硬门槛";
  items[6].note = "核对证书\n问招聘方";
  const text = reviewText(items);
  assert.match(text, /\[待确认\] 资格\n  核对证书\n问招聘方/);
  assert.ok(text.indexOf("资格") < text.indexOf("专业"));
  assert.match(text, /地点/);
  assert.doesNotMatch(text, /待遇|不要导出/);
  for (const item of items) item.category = "忽略";
  assert.equal(reviewSummary(items).included, 0);
  assert.doesNotMatch(reviewText(items), /核对证书|地点/);
});

test("changing jobs offers a clean checklist and only exact matches can reuse edits", () => {
  const prior = createReview("甲公司\n每周 3 天\n用户研究\n英语");
  prior[1].status = "满足";
  prior[1].note = "甲公司周一到周三";
  prior[2].category = "忽略";
  const plan = planReview(prior, createReview("乙公司\n每周 3 天\n用户调研\n英语"));
  assert.equal(plan.kept, 1);
  assert.equal(plan.removed, 1);
  assert.doesNotMatch(reviewText(plan.fresh), /甲公司|\[满足\]/);
  assert.equal(plan.merged[1].note, prior[1].note);
  assert.equal(plan.merged[2].category, "未分类");
  plan.merged[1].note = "修改";
  assert.equal(prior[1].note, "甲公司周一到周三");
});

test("long inputs preserve distinct lines through the final page", () => {
  const items = createReview(Array.from({ length: 2000 }, (_, index) => "要求" + index).join("\n"));
  assert.equal(items.length, 2000);
  assert.match(reviewText(items), /要求1999$/);
});
