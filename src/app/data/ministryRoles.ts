export type MinistryRole = {
  id?: string;
  key: string;
  name: string;
  title: string;
  position: string;
  bio: string;
  imageUrl: string;
  published: boolean;
  sortOrder: number;
};

const defaultRoles: Record<string, Omit<MinistryRole, "id" | "name" | "imageUrl" | "published" | "sortOrder">[]> = {
  worship: [
    { key: "coordination", title: "Music Coordination", position: "Worship planning and choir coordination", bio: "Coordinates choir planning, music ministry communication, and support for worship services." },
    { key: "session", title: "Session Authority", position: "Minister and Session oversight", bio: "Oversees worship, approves choir schedules, and guides hymn use in services." },
    { key: "adult", title: "Main / Adult Choir Master", position: "Adult choir leadership", bio: "Leads the main choir and supports adult choir members in worship." },
    { key: "women", title: "Women's Choir Master", position: "Women's choir leadership", bio: "Leads the women's choir and supports its members in worship." },
    { key: "youth", title: "Youth Choir Master", position: "Youth choir leadership", bio: "Leads the youth choir and supports young singers in worship." },
  ],
  youth: [
    { key: "chair", title: "Youth Steering Committee Chairperson", position: "Youth Ministry leadership", bio: "Coordinates the prayer-house youth groups and represents youth ministry to Session." },
    { key: "vice-chair", title: "Youth Steering Committee Vice-Chairperson", position: "Youth Ministry leadership", bio: "Supports the Chairperson and helps coordinate youth ministry activities." },
    { key: "secretary", title: "Youth Steering Committee Secretary", position: "Youth Ministry administration", bio: "Keeps records and communicates meeting schedules and youth events." },
    { key: "treasurer", title: "Youth Steering Committee Treasurer", position: "Youth Ministry finance", bio: "Handles youth group contributions, trip fees, and retreat funds." },
    { key: "prayer-house", title: "Prayer-House Youth Group Leaders", position: "Prayer-house youth leadership", bio: "Leads the weekly Bible study and fellowship for a specific prayer-house group." },
    { key: "choir", title: "Youth Choir Master", position: "Youth choir leadership", bio: "Leads the youth choir and supports young singers in worship." },
  ],
  children: [
    { key: "superintendent", title: "Sunday School Chair / Superintendent", position: "Children's Ministry leadership", bio: "Oversees the Sunday School program, coordinates teachers, and plans the annual curriculum and schedule." },
    { key: "age-teachers", title: "Age-Group Class Teachers", position: "Sunday School teaching", bio: "Teaches and cares for an age group such as toddlers, preschool, early primary, or upper primary." },
    { key: "vbs", title: "VBS Coordinator", position: "Vacation Bible School leadership", bio: "Plans and coordinates the concentrated holiday-period Vacation Bible School program." },
    { key: "choir", title: "Children's Choir Director", position: "Children's choir leadership", bio: "Leads the children's choir and supports young singers in worship." },
  ],
  women: [
    { key: "chair", title: "Chairperson", position: "Women's Ministry leadership", bio: "Represents Chigwirizano cha Amayi to Session and the wider parish." },
    { key: "vice-chair", title: "Vice Chairperson", position: "Women's Ministry leadership", bio: "Supports the Chairperson and helps coordinate the group's work." },
    { key: "secretary", title: "Secretary", position: "Women's Ministry administration", bio: "Records minutes and handles correspondence and scheduling." },
    { key: "vice-secretary", title: "Vice Secretary", position: "Women's Ministry administration", bio: "Supports the Secretary with records, correspondence, and scheduling." },
    { key: "treasurer", title: "Treasurer", position: "Member contributions", bio: "Manages regular member contributions and keeps the group's ordinary funds." },
    { key: "vice-treasurer", title: "Vice Treasurer", position: "Member contributions", bio: "Supports the Treasurer in recording and managing member contributions." },
    { key: "development-treasurer", title: "Development Treasurer", position: "Self-help and development projects", bio: "Tracks funds raised for Chigwirizano development and self-help projects separately from general church finances." },
    { key: "committee", title: "Committee Members", position: "Executive committee", bio: "Additional at-large members who round out the Chigwirizano executive." },
  ],
  men: [
    { key: "chair", title: "Men's Fellowship Chairperson", position: "Men's Ministry leadership", bio: "Coordinates the men's fellowship and represents the group to Session and the wider parish." },
    { key: "secretary", title: "Secretary", position: "Men's Ministry administration", bio: "Keeps minutes, records, correspondence, and schedules when the group is formally organized." },
    { key: "treasurer", title: "Treasurer", position: "Men's Ministry finance", bio: "Manages group contributions for men's retreats, prayer breakfasts, and service projects." },
    { key: "prayer", title: "Prayer / Bible Study Coordinator", position: "Prayer and discipleship", bio: "Coordinates prayer breakfasts and weekday prayer or Bible study groups, often the day-to-day functional leadership role." },
  ],
  outreach: [
    { key: "deacon", title: "Lead Deacon / Outreach Coordinator", position: "Diaconate · Outreach responsibility", bio: "Names the current deacon responsible for coordinating outreach and representing the ministry through its existing ordained office." },
    { key: "pantry", title: "Food Pantry Coordinator", position: "Food and mercy ministry", bio: "Manages food donations, storage, distribution, and practical support for households in need." },
    { key: "community", title: "Community Service Coordinator", position: "Local service projects", bio: "Organizes local service projects and helps volunteers respond to practical community needs." },
    { key: "partnerships", title: "Mission Partnerships Coordinator", position: "Hospital and mission partnerships", bio: "Liaises with Mulanje Mission Hospital outreach and community health programmes as a local mission partner." },
    { key: "elder", title: "Elder Oversight", position: "Kirk Session accountability", bio: "Provides ministry accountability through the Session while deacons lead the practical outreach work." },
  ],
};

export function getDefaultMinistryRoles(slug: string): MinistryRole[] {
  return (defaultRoles[slug] ?? []).map((role, index, roles) => ({
    ...role,
    name: "",
    imageUrl: "",
    published: true,
    sortOrder: roles.length - index,
  }));
}