export const categories = ["未分类", "硬门槛", "核心能力", "加分项", "忽略"] as const;
export const states = ["待确认", "满足", "部分满足", "未满足"] as const;

export type ReviewItem = {
  text: string;
  category: typeof categories[number];
  status: typeof states[number];
  note: string;
};

// Preserve alternatives, decimals, version numbers and terms such as C++.
export function createReview(jd: string): ReviewItem[] {
  const lines = jd.split(/[\r\n；;。\u2028\u2029]+/u)
    .map((line) => line.trim().replace(/^(?:[•●▪◆]|[-*]\s+|\d{1,2}(?:、(?!\s*\p{N})|\)|\.\s+))\s*/u, ""))
    .filter((line) => /[\p{L}\p{N}]/u.test(line));
  return Array.from(new Set(lines), (text) => ({
    text, category: "未分类", status: "待确认", note: "",
  }));
}

// Only carry work across changed inputs after the user picks that option.
export function planReview(previous: ReviewItem[], fresh: ReviewItem[]) {
  const edited = new Map(previous.filter((item) =>
    item.category !== "未分类" || item.status !== "待确认" || item.note
  ).map((item) => [item.text, item]));
  let kept = 0;
  const merged = fresh.map((item) => {
    const match = edited.get(item.text);
    if (!match) return item;
    kept++;
    return { ...match };
  });
  const removed = edited.size - kept;
  const message = "输入已修改。" + (kept ? "可沿用 " + kept + " 条原文相同的分类、判断和笔记，请重新核实。" : "")
    + (removed ? "有 " + removed + " 条已改写或移除的记录无法沿用。" : "")
    + "换了岗位建议重新核对。确认后会替换原清单。";
  return { fresh, merged, kept, removed, message };
}

// Prompts never set a category or decide whether the applicant qualifies.
export function reviewHint(text: string): string {
  const minimum = text.match(/至少|不少于|不低于|必须|仅限|\b(?:must|required|at least)\b/i)?.[0];
  // “优先响应” describes work order. Treat only clear hiring preferences as a hint.
  const preference = text.match(/加分项?|\b(?:preferred|nice[- ]to[- ]have)\b/i)?.[0]
    ?? (/(?:经验|经历|背景|相关|者|专业|学历|学位|毕业生|在校生|到岗|实习|天|日|周|月|年|技能|作品|证书|能力|熟练|同学|人选|候选人)\s*优先(?!级|顺序|响应|解决|处理|安排)|优先(?:录用|招聘|面试|考虑有)/.test(text)
      ? "优先" : undefined);
  const schedule = /到岗|出勤|每周|每星期|实习期/.test(text);
  if (/(?:不|无|非)(?:是)?(?:必须|要求|需要)|不限|无需|不强制|非硬性|\bnot required\b/i.test(text)) {
    return "这里有限制放宽的说法。先看它具体修饰哪一项，再判断其他条件。";
  }
  if (preference && (minimum || (schedule && /[,，、]/.test(text)))) {
    return "同一句可能有两层条件。把最低要求和「" + preference + "」的部分分开核对，别把两者都当门槛。";
  }
  if (preference) return "「" + preference + "」通常是加分信号。缺这项经历时，先看岗位的必备条件是否满足。";
  if (minimum && schedule) return "先核对「" + minimum + "」要求的时间。算上课表和通勤，每周能稳定到岗几天？";
  if (minimum) return "核对「" + minimum + "」对应的具体要求。信息还不全时，先记下需要向招聘方确认的问题。";
  if (/用户反馈|需求分析|用户调研|用户访谈/.test(text)) return "想想课程或项目经历。你问过谁，整理出了哪些需求，交给了谁？";
  if (/数据分析|分析数据|数据处理/.test(text)) return "选一次真实的数据分析。你处理了什么数据，得出了什么结论，谁用到了它？";
  if (/跨部门|团队协作|沟通协作/.test(text)) return "回想一次合作。你负责哪一步，和谁协调，最后一起交付了什么？";
  return "";
}

export function reviewSummary(items: ReviewItem[]) {
  const included = items.filter((item) => item.category !== "忽略");
  const pending = included.filter((item) => item.category === "未分类").length;
  const unresolved = included.filter((item) => item.category === "硬门槛" && item.status !== "满足").length;
  const needsEvidence = included.filter((item) => item.category === "核心能力"
    && item.status !== "未满足" && !item.note.trim()).length;
  return {
    included: included.length, ignored: items.length - included.length,
    pending, unresolved, needsEvidence,
  };
}

export function reviewText(items: ReviewItem[]): string {
  const { included, pending, unresolved, needsEvidence } = reviewSummary(items);
  const lines = [
    "JD Lens · 手动核对清单",
    `保留 ${included} 条，未分类 ${pending} 条`,
    `尚未确认满足的硬门槛 ${unresolved} 条，待补记录的核心能力 ${needsEvidence} 条`,
  ];
  for (const category of ["硬门槛", "核心能力", "加分项", "未分类"]) {
    const group = items.filter((item) => item.category === category);
    if (!group.length) continue;
    lines.push("", category);
    for (const item of group) {
      lines.push(`[${item.status}] ${item.text}`);
      if (item.note.trim()) lines.push(`  ${item.note.trim()}`);
    }
  }
  return lines.join("\n");
}
