/** Reduce XSS risk in stored plain-text fields (React still escapes on output). */
export function sanitizePlainText(input: string, maxLen: number): string {
  const trimmed = input.trim().slice(0, maxLen);
  return trimmed.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}
