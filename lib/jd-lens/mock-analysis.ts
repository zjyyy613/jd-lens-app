import type { AnalysisResult } from "./types";

export const exampleJd = `AI 产品实习生
参与大模型产品及行业调研，跟踪竞品与应用场景。
参与用户需求分析，整理用户反馈。协助撰写产品方案或 PRD。
与设计、研发等团队协作，跟进方案落地。
具备基础数据分析能力。每周至少实习 3 天。
有 To B / AI 产品相关实习经历优先。`;

export const exampleBackground = "建筑学大三。参加过社区更新社会实践，和队友分工访谈居民，我负责把访谈内容整理成需求清单，和团队一起完成汇报。平时会使用 AI 工具和 Prompt 工作流，也尝试做过个人 AI 产品。没有正式 To B / AI 产品实习经历。";

export const mockAnalysis: AnalysisResult = {
  job: {
    title: "AI 产品实习生",
    company: null,
    location: null,
    core_mission: "把大模型的能力与真实用户问题连接起来，协助团队判断哪些需求值得做，并将需求整理成可讨论、可执行的产品方案。",
    main_responsibilities: [
      { text: "跟踪大模型产品与行业动态，整理竞品和应用场景。", basis: "explicit" },
      { text: "参与用户需求分析，协助撰写产品方案或 PRD。", basis: "explicit" },
      { text: "与设计、研发等团队协作，跟进方案落地。", basis: "explicit" },
    ],
    evaluation_focus: [
      { text: "具备基础数据分析能力。", basis: "explicit" },
      { text: "能解释用户为什么需要这个功能，而不只是展示 AI 工具用法。", basis: "inferred" },
      { text: "能把调研发现转成明确的产品取舍，并与团队沟通。", basis: "inferred" },
    ],
  },
  requirements: [
    {
      id: "r1", requirement: "每周至少实习三天", type: "hard_gate", basis: "explicit",
      jd_evidence: "每周至少实习 3 天。", candidate_status: "unknown", candidate_evidence: [],
      assessment: "背景中没有可实习天数，暂时无法判断是否满足这项硬性门槛。需要先核对课表与到岗安排。",
    },
    {
      id: "r2", requirement: "理解大模型产品与应用场景，参与产品 / 行业调研", type: "must_have", basis: "explicit",
      jd_evidence: "参与大模型产品及行业调研，跟踪竞品与应用场景。", candidate_status: "partial",
      candidate_evidence: [{ text: "实践过 AI 工具与 Prompt 工作流，并尝试制作个人 AI 产品。", type: "direct" }],
      assessment: "已有应用实践，可以支持对产品的理解；但尚未提供竞品对比、行业研究或调研结论，不能等同于完整的调研能力证明。",
    },
    {
      id: "r3", requirement: "参与用户需求分析，整理用户反馈", type: "must_have", basis: "explicit",
      jd_evidence: "参与用户需求分析，整理用户反馈。", candidate_status: "met",
      candidate_evidence: [{ text: "在社会实践中完成访谈，并将访谈内容整理成需求。", type: "transferable" }],
      assessment: "访谈与需求整理经历能够迁移到实习岗位，满足参与基础需求分析的要求；这不代表已经具备复杂商业场景的独立研究能力。",
    },
    {
      id: "r4", requirement: "将需求整理成产品方案或 PRD", type: "must_have", basis: "explicit",
      jd_evidence: "协助撰写产品方案或 PRD。", candidate_status: "partial",
      candidate_evidence: [{ text: "做过个人 AI 产品尝试，对从想法到产品的过程有初步实践。", type: "direct" }],
      assessment: "产品尝试与岗位相关，但没有展示需求边界、用户流程、方案取舍或验收标准，目前证据不足以确认能够产出可协作的产品文档。",
    },
    {
      id: "r5", requirement: "与不同角色协作并推动任务", type: "must_have", basis: "explicit",
      jd_evidence: "与设计、研发等团队协作，跟进方案落地。", candidate_status: "partial",
      candidate_evidence: [{ text: "社会实践中参与团队分工、沟通与共同交付。", type: "transferable" }],
      assessment: "具备团队协作的可迁移经验，但尚未提供与设计、研发协作的具体案例，仍需适应产品团队的工作方式。",
    },
    {
      id: "r6", requirement: "具备基础数据分析能力", type: "must_have", basis: "explicit",
      jd_evidence: "具备基础数据分析能力。", candidate_status: "unknown", candidate_evidence: [],
      assessment: "目前没有数据分析实例。可以回想调研中是否整理过问卷数据，或用表格分析过反馈分布。",
    },
    {
      id: "r7", requirement: "有 To B / AI 产品相关实习经历", type: "nice_to_have", basis: "explicit",
      jd_evidence: "有 To B / AI 产品相关实习经历优先。", candidate_status: "not_met",
      candidate_evidence: [{ text: "明确表示没有正式 To B / AI 产品实习经历。", type: "direct" }],
      assessment: "你没有相关正式实习，个人项目也不能替代这项经历。它属于加分项，不应单独成为放弃投递的理由。",
    },
  ],
  gaps: [
    { gap: "每周可实习天数尚未确认", gap_type: "information", related_requirement_ids: ["r1"], importance: "blocking", assessment: "这是尚待确认的信息，而非已经不符合资格。若无法达到每周三天，就会影响本次投递判断。" },
    { gap: "基础数据分析能力的信息不足", gap_type: "information", related_requirement_ids: ["r6"], importance: "important", assessment: "可补充一次真实的数据整理经历，说明你如何处理数据、得出什么结论。" },
    { gap: "缺少可供评估的调研与产品方案材料", gap_type: "evidence", related_requirement_ids: ["r2", "r4"], importance: "important", assessment: "已有 AI 产品实践，但尚未看到从问题、调研到方案取舍的完整证据。优先整理现有项目，而不是包装不存在的成果。" },
  ],
  recommendation: {
    verdict: "有条件投递",
    summary: "你的 AI 实践和访谈经历与岗位有交集，跨专业本身不是这份 JD 的排除条件。先确认实习时间，再补齐能说明产品思考过程的真实材料，值得尝试投递。",
    key_reasons: [
      { reason: "访谈与需求整理有可迁移证据，AI 工具和个人产品实践也提供了相关起点。", related_requirement_ids: ["r2", "r3"] },
      { reason: "每周至少三天的硬性门槛还未确认，产品方案与数据分析也需要补充材料。", related_requirement_ids: ["r1", "r4", "r6"] },
      { reason: "正式 To B / AI 产品实习属于优先条件，缺少这项经历并不直接阻断投递。", related_requirement_ids: ["r7"] },
    ],
    pre_apply_actions: [
      { action: "先核对每周可实习天数", why: "对照课表和实际安排，明确能否每周至少实习三天；这会直接影响是否值得继续准备。", related_requirement_ids: ["r1"] },
      { action: "把现有 AI 产品尝试整理成一页真实案例", why: "写清用户问题、参考过的产品、关键取舍和方案流程；若做过数据分析，补充真实过程与结论，没有做过就明确说明。", related_requirement_ids: ["r2", "r4", "r6"] },
    ],
  },
};
