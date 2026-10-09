/** Replace image URLs with parish photos when available. */

export type LeadershipRole = {
  id: string;
  name?: string;
  title: string;
  position: string;
  category?: string;
  imageUrl: string;
  bio: string;
};

export function isModeratorRole(person: Pick<LeadershipRole, "title" | "position">): boolean {
  return /\bmoderator\b/i.test(`${person.title} ${person.position}`);
}

export function isDeaconRole(person: Pick<LeadershipRole, "title" | "position"> & { category?: string }): boolean {
  return /\bdeacon(?:s|ate)?\b/i.test(`${person.title} ${person.position} ${person.category ?? ""}`);
}

export function getAboutLeadership(people: LeadershipRole[]): LeadershipRole[] {
  const visiblePeople = people.filter((person) => !isModeratorRole(person));
  const deacons = visiblePeople.filter(isDeaconRole);
  const otherLeaders = visiblePeople.filter((person) => !isDeaconRole(person));
  return [...otherLeaders.slice(0, 3), ...deacons];
}

export function getAdditionalLeadership(people: LeadershipRole[]): LeadershipRole[] {
  const aboutIds = new Set(getAboutLeadership(people).map((person) => person.id));
  return people.filter((person) => !isModeratorRole(person) && !aboutIds.has(person.id));
}

export const LEADERSHIP_ROLES: LeadershipRole[] = [
  {
    id: "minister",
    title: "Parish minister",
    position: "Moderator of session · Minister of Word and sacrament",
    imageUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop&q=80",
    bio: "Preaching, pastoral care, and oversight of worship and teaching in line with CCAP order.",
  },
  {
    id: "clerk",
    title: "Clerk of session",
    position: "Session · Records and correspondence",
    imageUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop&q=80",
    bio: "Maintains session records, prepares minutes, and coordinates communication with presbytery.",
  },
  {
    id: "elder1",
    title: "Ruling elder",
    position: "Session · Worship and discipline",
    imageUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&h=400&fit=crop&q=80",
    bio: "Shepherding members, visiting families, and supporting the parish’s spiritual oversight.",
  },
  {
    id: "elder2",
    title: "Ruling elder",
    position: "Session · Youth and Christian education",
    imageUrl: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400&h=400&fit=crop&q=80",
    bio: "Supports Sunday school, youth teaching, and safe recruitment in line with session policy.",
  },
  {
    id: "deacon",
    title: "Deacon convener",
    position: "Diaconate · Mercy and care",
    imageUrl: "https://images.unsplash.com/photo-1519345182560-3f291a0c1b8f?w=400&h=400&fit=crop&q=80",
    bio: "Coordinates practical help for those in need and works with the treasurer on designated offerings.",
  },
  {
    id: "treasurer",
    title: "Parish treasurer",
    position: "Finance · Stewardship",
    imageUrl: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400&h=400&fit=crop&q=80",
    bio: "Faithful administration of the Lord’s gifts, budgets, and reporting to session and congregation.",
  },
];

/** Deacons and the first three other roles are featured on About. */
export const LEADERSHIP_PREVIEW = getAboutLeadership(LEADERSHIP_ROLES);
