// A local editing aid, deliberately limited to a few common patterns.
// Bound the email match to avoid quadratic work on long pasted text.
export function redactContacts(value: string): string {
  return value
    .replace(/[a-zA-Z0-9.!#$%&'*+/=?^_{}|~-]{1,64}@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, "【邮箱已隐藏】")
    .replace(/(?<!\d)\d{6}(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx](?!\d)/g, "【证件号已隐藏】")
    // Pasted resumes may use full-width digits, nonbreaking spaces or hyphens.
    .replace(/(?<![\d０-９])(?:[+＋]?[8８][6６][\p{Zs}\p{Pd}\t]*)?[1１][3-9３-９][\d０-９](?:[\p{Zs}\p{Pd}\t]*[\d０-９]{4}){2}(?![\d０-９])/gu, "【手机号已隐藏】");
}
