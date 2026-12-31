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
    .map((line) => line.trim().replace(/^(?:[•●▪◆]|[-*]\s+|\d{1,2}[、)]|\d{1,2}\.\s+)\s*/u, ""))
    .filter((line) => /[\p{L}\p{N}]/u.test(line));
  return Array.from(new Set(lines), (text) => ({
    text, category: "未分类", status: "待确认", note: "",
  }));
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
