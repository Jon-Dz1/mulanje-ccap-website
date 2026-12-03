/** Replace image URLs with parish photos when available. */

export type LeadershipRole = {
  id: string;
  name?: string;
  title: string;
  position: string;
  category?: string;
  imageUrl: string;
};

export function isModeratorRole(person: Pick<LeadershipRole, "title" | "position">): boolean {
  return /\bmoderator\b/i.test(`${person.title} ${person.position}`);
}

export function isDeaconRole(person: Pick<LeadershipRole, "title" | "position"> & { category?: string }): boolean {
  return /\bdeacon(?:s|ate)?\b/i.test(`${person.title} ${person.position} ${person.category ?? ""}`);
}

export function formatLeaderName(name: string, title = "", position = ""): string {
  const trimmed = name.trim();
  if (!trimmed) return "";

  const prefixed = trimmed.match(/^((?:Rev(?:erend)?|Dr|Mr|Mrs|Ms|Miss|Prof(?:essor)?))\.?\s+(.+)$/i);
  const bareName = prefixed ? prefixed[2].trim() : trimmed;
  const prefix = prefixed?.[1]?.toLowerCase();

  if (/^rev(?:erend)?$/i.test(prefix ?? "")) return `Rev ${bareName}`;
  if (/^mr$/i.test(prefix ?? "")) return `Mr ${bareName}`;
  if (/^mrs$/i.test(prefix ?? "")) return `Mrs ${bareName}`;
  if (/^ms$/i.test(prefix ?? "")) return `Ms ${bareName}`;
  if (/^miss$/i.test(prefix ?? "")) return `Miss ${bareName}`;
  if (/^dr$/i.test(prefix ?? "")) return `Dr ${bareName}`;
  if (/^prof(?:essor)?$/i.test(prefix ?? "")) return `Prof ${bareName}`;

  if (/\bminister\b|\bmoderator\b/i.test(`${title} ${position}`)) return `Rev ${bareName}`;
  if (/^(elder|ruling elder|deacon|deacon convener|parish treasurer|treasurer|clerk|clerk of session)$/i.test(title.trim())) {
    return bareName;
  }
  return bareName;
}

export function getLeadershipDisplayTitle(title: string): string {
  if (/^Choir Leader\(s\)$/i.test(title)) return "Choir leaders";
  if (/^Elders$/i.test(title)) return "Elder";
  if (/^Deacons$/i.test(title)) return "Deacon";
  return title;
}

export function getLeaderPhotoPositionClass(name?: string): string {
  if (name && /\bkasonga\b/i.test(name)) return "object-[center_30%]";
  if (name && /\b(jajaire|fafa|jalama|pauline)\b/i.test(name)) return "object-[center_22%]";
  return "object-top";
}

export function getAboutLeadership(people: LeadershipRole[]): LeadershipRole[] {
  const visiblePeople = people.filter((person) => !isModeratorRole(person) && !isMinistryLeader(person));
  const deacons = visiblePeople.filter(isDeaconRole);
  const otherLeaders = visiblePeople.filter((person) => !isDeaconRole(person));
  return [...otherLeaders.slice(0, 3), ...deacons];
}

export function isMinistryLeader(person: Pick<LeadershipRole, "category">): boolean {
  return /^Ministry\s*&\s*Fellowship Leaders$/i.test(person.category ?? "");
}

export function getLeadershipPagePeople<T extends LeadershipRole>(people: T[]): T[] {
  const aboutIds = new Set(getAboutLeadership(people).map((person) => person.id));
  return people.filter((person) => !isModeratorRole(person) && !isMinistryLeader(person) && !aboutIds.has(person.id));
}

export function getMinistryLeadership<T extends LeadershipRole>(people: T[]): T[] {
  return people.filter(isMinistryLeader);
}

export const LEADERSHIP_ROLES: LeadershipRole[] = [
  {
    id: "minister",
    title: "Parish Minister",
    position: "Moderator of session · Minister of Word and sacrament",
    imageUrl: "",
  },
  {
    id: "clerk",
    title: "Clerk of session",
    position: "Session · Records and correspondence",
    imageUrl: "",
  },
  {
    id: "elder1",
    title: "Ruling elder",
    position: "Session · Worship and discipline",
    imageUrl: "",
  },
  {
    id: "elder2",
    title: "Ruling elder",
    position: "Session · Youth and Christian education",
    imageUrl: "",
  },
  {
    id: "deacon",
    title: "Deacon convener",
    position: "Diaconate · Mercy and care",
    imageUrl: "",
  },
  {
    id: "treasurer",
    title: "Parish treasurer",
    position: "Finance · Stewardship",
    imageUrl: "",
  },
];

/** Deacons and the first three other roles are featured on About. */
export const LEADERSHIP_PREVIEW = getAboutLeadership(LEADERSHIP_ROLES);
