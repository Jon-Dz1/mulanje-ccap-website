export function normalizeLeaderName(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/^(?:rev(?:erend)?|dr|doctor|mr|mrs|ms|miss|prof(?:essor)?|sir)\.?\s+/, "")
    .replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}
