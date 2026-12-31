// A local editing aid, deliberately limited to a few common patterns.
// Bound the email match to avoid quadratic work on long pasted text.
export function redactContacts(value: string): string {
  return value
    .replace(/[a-zA-Z0-9.!#$%&'*+/=?^_{}|~-]{1,64}@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, "【邮箱已隐藏】")
    .replace(/(?<!\d)\d{6}(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx](?!\d)/g, "【证件号已隐藏】")
    .replace(/(?<!\d)(?:\+?86[ -]?)?1[3-9]\d[ -]?\d{4}[ -]?\d{4}(?!\d)/g, "【手机号已隐藏】");
}
