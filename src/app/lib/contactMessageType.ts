type ContactMessage = { subject: string; message: string; teamSlug: string };

export function getMinistryApplicationName(row: ContactMessage) {
  if (row.teamSlug) {
    return row.teamSlug.split("-").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
  }
  if (row.subject.trim() && /\bhow can i join\b/i.test(row.message)) {
    return row.subject.trim();
  }
  return null;
}
