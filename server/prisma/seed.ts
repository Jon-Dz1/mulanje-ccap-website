import { PrismaClient } from "../generated/prisma-v3";

const prisma = new PrismaClient();

function adminName(displayName: string, email: string) {
  const savedName = displayName.trim();
  if (savedName) return savedName;
  const localPart = email.split("@")[0].replace(/[._-]+/g, " ").trim();
  return localPart.replace(/\b\p{L}/gu, (letter) => letter.toLocaleUpperCase()) || "Parish admin";
}

async function main() {
  await prisma.sermonRecording.deleteMany({ where: { audioUrl: { contains: "soundhelix.com" } } });
  const mountainSermons = await prisma.sermonRecording.findMany({
    where: { title: "Faith That Moves Mountains", dateLabel: "2026-09-20" },
    orderBy: { createdAt: "asc" },
  });
  if (mountainSermons.length > 1) {
    const keeper = mountainSermons.find((sermon) => sermon.audioUrl.trim()) ?? mountainSermons[0];
    await prisma.sermonRecording.deleteMany({ where: { id: { in: mountainSermons.filter((sermon) => sermon.id !== keeper.id).map((sermon) => sermon.id) } } });
  }

  const legacySermons = await prisma.sermonRecording.findMany({ where: { postedBy: "Parish admin" }, select: { id: true } });
  for (const sermon of legacySermons) {
    const audit = await prisma.auditLog.findFirst({
      where: { entity: "SermonRecording", entityId: sermon.id, action: "create", adminId: { not: null } },
      orderBy: { createdAt: "asc" },
    });
    if (!audit?.adminId) continue;
    const admin = await prisma.admin.findUnique({ where: { id: audit.adminId }, select: { email: true, displayName: true } });
    if (admin) await prisma.sermonRecording.update({ where: { id: sermon.id }, data: { postedBy: adminName(admin.displayName, admin.email) } });
  }
  const sermonsWithEmail = await prisma.sermonRecording.findMany({ where: { postedBy: { contains: "@" } }, select: { id: true, postedBy: true } });
  const oldAdminEmails = [...new Set(sermonsWithEmail.map(({ postedBy }) => postedBy))];
  const adminsByEmail = await prisma.admin.findMany({ where: { email: { in: oldAdminEmails } }, select: { email: true, displayName: true } });
  const adminNames = new Map(adminsByEmail.map((admin) => [admin.email, adminName(admin.displayName, admin.email)]));
  for (const sermon of sermonsWithEmail) {
    await prisma.sermonRecording.update({ where: { id: sermon.id }, data: { postedBy: adminNames.get(sermon.postedBy) ?? "Parish admin" } });
  }

  const ev = await prisma.churchEvent.count();
  if (ev === 0) {
    await prisma.churchEvent.create({
      data: {
        title: "Community service day",
        date: "May 10, 2026",
        time: "9:00 AM - 3:00 PM",
        location: "Mulanje parish",
        description: "Serve together in the community.",
        category: "Outreach",
        sortOrder: 10,
      },
    });
    console.log("Seeded sample event.");
  }
  const mvanoCeremony = await prisma.churchEvent.findFirst({
    where: { title: "Mvano ceremony", date: "2026-11-29" },
  });
  if (!mvanoCeremony) {
    await prisma.churchEvent.create({
      data: {
        title: "Mvano ceremony",
        date: "2026-11-29",
        time: "All day",
        location: "Mulanje Mission CCAP Church",
        description: "You are all invited.",
        category: "Special event",
        published: true,
        sortOrder: 100,
      },
    });
    console.log("Seeded Mvano ceremony event.");
  }

  const leadershipRoles = [
    ["Rev Moyenda Kanjerwa", "Minister and Moderator", "Spiritual & Governing Leadership", "Pastoral head of the congregation and chair of Session."],
    ["", "Session Clerk", "Spiritual & Governing Leadership", "Records minutes, keeps membership rolls, and handles official correspondence."],
    ["Mr Jasi", "Elders", "Spiritual & Governing Leadership", "Session / Kirk Session members serving as the congregation's governing authority."],
    ["Mrs Dafta", "Deacons", "Spiritual & Governing Leadership", "The compassion and service arm, visiting the sick, supporting the needy, and organizing outreach."],
    ["Mrs Karonga", "Church Treasurer", "Administrative & Financial", "Handles day-to-day offerings, collections, and disbursements."],
    ["Mr Tebulo Kalenje", "Accountant / Finance Committee Chair", "Administrative & Financial", "Records, reconciles, and reports financial activity separately from the Treasurer."],
    ["Mrs Tasazwanayo", "Property / Trustees Committee", "Administrative & Financial", "Oversees buildings, land, maintenance, and parish property."],
    ["Mr Mmagu Kaphiri", "Choir Leader(s)", "Ministry & Fellowship Leaders", "Leads the main choir and youth choir where applicable."],
    ["Mr Jasten Kadeyala", "Sunday School Superintendent", "Ministry & Fellowship Leaders", "Coordinates Sunday school teaching and Christian education."],
    ["", "Women's Fellowship Chairperson", "Ministry & Fellowship Leaders", "Leads the women's fellowship and its fellowship and service work."],
    ["Mr Kalopa", "Men's Fellowship Chairperson", "Ministry & Fellowship Leaders", "Coordinates men's fellowship, discipleship, and service."],
    ["Mr Buluzi Bakili", "Youth / Christian Fellowship Leader", "Ministry & Fellowship Leaders", "Supports youth and Christian fellowship activities."],
    ["Mrs Deliya Khamo", "Communications / Media Contact", "Optional Parish Contacts", "Manages parish news, announcements, and public communications."],
    ["Mrs Gideon Khoza", "Prayer Coordinator", "Optional Parish Contacts", "Coordinates prayer requests and connects the prayer inbox with pastoral care."],
  ] as const;
  const legacyLeadership = [
    ["Minister / Moderator (Head of Station)", "Minister and Moderator"],
    ["Parish minister", "Minister and Moderator"],
    ["Clerk of session", "Session Clerk"],
    ["Ruling elder", "Elders"],
  ] as const;
  for (const [oldTitle, newTitle] of legacyLeadership) {
    const legacy = await prisma.leadershipPerson.findFirst({ where: { title: oldTitle } });
    const role = leadershipRoles.find((item) => item[1] === newTitle);
    if (legacy && role) await prisma.leadershipPerson.update({ where: { id: legacy.id }, data: { title: role[1], position: role[2], category: role[2], bio: role[3] } });
  }
  await prisma.leadershipPerson.deleteMany({ where: { id: { startsWith: "seed-leadership-" } } });
  for (const [index, [name, title, category, bio]] of leadershipRoles.entries()) {
    const existing = await prisma.leadershipPerson.findFirst({ where: { title, category } });
    if (existing) await prisma.leadershipPerson.update({ where: { id: existing.id }, data: { name, position: category, bio, sortOrder: leadershipRoles.length - index } });
    else await prisma.leadershipPerson.create({ data: { name, title, position: category, category, bio, sortOrder: leadershipRoles.length - index } });
  }
  console.log("Seeded leadership role structure.");

  const settings = [
    ["shortName", "Mulanje Mission CCAP"], ["legalName", "Church of Central Africa Presbyterian"],
    ["tagline", "Worship rooted in Scripture, community shaped by grace, witness lived in faithful service."],
    ["city", "Mulanje"], ["country", "Malawi"], ["address", "Near Mulanje Mission Hospital, Mulanje, Malawi"], ["phoneDisplay", "+265 997 219 958"], ["email", "info@mulanjeccap.org"], ["sundayMorning", "English service: 6:00 AM – 8:00 AM; Chichewa service: 8:00 AM – 10:00 AM"], ["midweekStudy", "Wednesday prayer: time announced"],
  ];
  for (const [key, value] of settings) await prisma.siteSetting.upsert({ where: { key }, update: ["phoneDisplay", "shortName", "legalName", "address", "email", "sundayMorning", "midweekStudy"].includes(key) ? { value } : {}, create: { key, value } });

  const ministries = [
    ["youth", "Youth", "Sparkles", "Youth grow in faith, build friendships, and serve their community through Christian Youth Fellowship groups.", "Christian Youth Fellowship brings young people from the prayer houses together to grow in faith, serve their communities, and share fellowship.", ["Join your prayer-house's weekly youth Bible study", "Audition for the Youth Choir", "Stand for election to the Steering Committee (Chairperson, Vice-Chair, Secretary, or Treasurer) when terms open", "Attend Presbytery/Synod youth conferences when announced"]],
    ["children", "Children", "Baby", "Children across the parish learn Scripture, prayer, and worship through Sunday School, with support from age-group teachers and families.", "The Sunday School Superintendent coordinates the programme, while age-group teachers care for children and the children's choir supports worship. Ask the parish about current classes and schedules.", ["Ask the Sunday School Superintendent about classes and schedules", "Join an age-group Sunday School class", "Help teach or care for a Sunday School class", "Take part in the children's choir when it is meeting"]],
    ["worship", "Worship", "Music", "Choirs and worship volunteers serve the parish through music, Scripture, prayer, and shared leadership.", "The minister and Session guide worship, with music coordination and the main, women's, and youth choirs supporting services. Readers and other volunteers help lead prayer and Scripture.", ["Speak with a Choir Master about joining a parish choir", "Ask the Music Coordinator about rehearsals and music support", "Volunteer for Scripture reading, prayer, or hospitality", "Help with worship media or technical support where available"]],
    ["women", "Women", "Hand", "Chigwirizano cha Amayi brings women together across the parish for spiritual growth, mutual support, fellowship, and service.", "The Chairperson and committee coordinate Chigwirizano cha Amayi, its fellowship, and its service and self-help work. The group is represented to Session through its leadership.", ["Ask the Chairperson how to join and when the group meets", "Take part in prayer, Bible study, and fellowship", "Serve through parish care and community projects", "Support self-help and development work when organized"]],
    ["men", "Men", "Handshake", "Men's Fellowship brings men together for prayer, Bible study, fellowship, and service in parish and community life.", "The Fellowship Chairperson represents the group to Session, while the Prayer and Bible Study Coordinator helps organize discipleship gatherings. Members serve together as needs arise.", ["Ask the Fellowship Chairperson how to join and when the group meets", "Take part in prayer and Bible study", "Serve in parish and community projects", "Support fellowship activities through your time and skills"]],
    ["outreach", "Outreach", "Globe", "The parish serves neighbours through its diaconate, practical care, and community service.", "Deacons coordinate practical outreach under Session oversight. Contact the Lead Deacon or Outreach Coordinator to learn which local needs and service projects are active.", ["Speak with the Lead Deacon about current outreach needs", "Help with visits and practical care for neighbours", "Join parish community service projects when organized", "Ask about current mission and community-health partnerships"]],
  ] as const;
  for (const [index, [slug, name, icon, description, details, activityList]] of ministries.entries()) {
    const activities = activityList.join("\n");
    const existing = await prisma.ministry.findUnique({ where: { slug }, select: { activities: true } });
    await prisma.ministry.upsert({
      where: { slug },
      update: !existing?.activities.trim() ? { description, details, activities } : {},
      create: { slug, name, icon, description, details, activities, sortOrder: ministries.length - index },
    });
  }

  const institutions = [
    ["mulanje-mission-hospital", "Mulanje Mission Hospital", "hospital", "A mission hospital serving Mulanje and surrounding communities.", "Serving the Mulanje community since the late 1800s, and on its current site since 1928."],
    ["mulanje-mission-nursing-college", "Mulanje Mission Nursing College", "college", "Training nursing and midwifery professionals, with Public Health and Nutrition and Food Science programmes in Mulanje, Malawi.", "Located in Mulanje, Malawi, Mulanje Mission College of Nursing trains nursing and midwifery professionals and offers programmes in Public Health and Nutrition and Food Science."],
    ["mulanje-mission-secondary-school", "Mulanje Mission Community Day Secondary School", "school", "A coeducational Community Day Secondary School in Mulanje, Malawi, established in 1990.", "The school provides secondary education from Form One to Form Four in classrooms supported by a library, computer laboratory, and science laboratory."],
    ["mulanje-mission-primary-school", "Mulanje Mission Primary School", "school", "A primary school nurturing children through learning and care.", ""],
  ] as const;
  for (const [index, [slug, name, category, description, details]] of institutions.entries()) {
    await prisma.institution.upsert({
      where: { slug },
      update: { name, category, description, details },
      create: { slug, name, category, description, details, sortOrder: institutions.length - index },
    });
  }

  const institutionLeadership = {
    "mulanje-mission-hospital": [
      ["Dr Andrea Van Acker", "Medical Director", "Clinical leadership", "Provides overall clinical leadership and governance for the hospital and its clinical services."],
      ["Dr Daniel Chiluzi", "Medical Officer in Charge", "Clinical management", "Leads medical supervision and coordination of patient care and clinical activities."],
      ["Mrs Tabu Chirwa Gonani", "Principal Nursing Officer", "Nursing leadership", "Oversees nursing standards, teaching coordination, and nursing staff leadership."],
      ["Mr Richard Nyirenda", "Accountant", "Finance and administration", "Manages institutional accounts, budgets, and financial administration."],
      ["Ms Annie Bwanaisa", "Primary Health Care Coordinator", "Community health delivery", "Coordinates primary health care and community-based health outreach functions."],
      ["Mr Tikondwe Katumbi", "Human Resource Management Officer", "People and operations", "Supports staffing, employee management, and institutional human resource administration."],
    ],
    "mulanje-mission-nursing-college": [
      ["Vice Principal", "Vice Principal", "College administration", "Supports the Principal and coordinates the day-to-day administration of the college."],
      ["Registrar", "Registrar", "Records and student administration", "Oversees admissions, student records, examinations, and official college documentation."],
      ["Dean", "Dean", "Academic affairs", "Coordinates teaching, learning, student support, and academic standards across the college."],
    ],
    "mulanje-mission-secondary-school": [
      ["Susan Kaunda", "Headteacher", "School leadership", "Provides overall leadership for the school, its staff, learners, and academic programme in line with the school's mission and standards."],
      ["Jeremiah Milanzi", "Deputy Headteacher", "School administration", "Supports the Headteacher and coordinates day-to-day administration, school operations, and learner welfare."],
      ["Gilbert Zidana", "Head of Sciences", "Science department leadership", "Leads the science department and supports teaching, learning, and academic standards in the sciences."],
      ["Victor Matunda", "Head of Languages", "Languages department leadership", "Coordinates language teaching and promotes academic excellence in literacy, communication, and language studies."],
      ["Phyoka Mhango", "Head of Humanities", "Humanities department leadership", "Leads the humanities subjects and strengthens teaching, discipline, and learner development in the social sciences and arts."],
    ],
    "mulanje-mission-primary-school": [
      ["Name to be confirmed with the school", "Headteacher", "School leadership", "This leadership post is still awaiting confirmation from the school or parish office; the current name has not been verified."],
      ["Name to be confirmed with the school", "Deputy Headteacher", "School administration", "This leadership post is still awaiting confirmation from the school or parish office; the current name has not been verified."],
    ],
  } as const;
  for (const [slug, roles] of Object.entries(institutionLeadership)) {
    const institution = await prisma.institution.findUnique({ where: { slug } });
    if (!institution) continue;
    await prisma.institutionLeadership.deleteMany({ where: { institutionId: institution.id } });
    await prisma.institutionLeadership.createMany({ data: roles.map(([name, title, position, bio], index) => ({ institutionId: institution.id, name, title, position, bio, sortOrder: roles.length - index })) });
  }
  console.log("Seeded institution leadership roles.");

  const folders = [
    ["worship-sermons", "Worship and sermons", "Lord's Day services, preaching, liturgy, and special worship gatherings.", "/hero-worship-1037.webp"],
    ["community-outreach", "Community and outreach", "Visits, mercy ministry, community projects, and regional witness.", "/mulanje-mission-hospital-campus.jpg"],
    ["youth-families", "Youth and families", "Sunday school, youth events, guilds, and family fellowship.", "/mulanje-mission-primary-school-optimized.jpg"],
    ["church-building-history", "Church building and history", "The church buildings, heritage, and story of Mulanje Mission.", "/our-story-1280.jpg"],
  ] as const;
  const seededPhotos: Record<string, string[]> = {
    "worship-sermons": [
      "/hero-worship-768.webp", "/hero-worship-1037.webp", "/hero-worship-768.jpg",
      "/mulanje-rainbow-hero-1254.jpg", "/our-story-1280.jpg", "/mulanje-mission-hospital.jpg",
      "/mulanje-mission-hospital-campus.jpg", "/mulanje-mission-nursing-college.jpg",
      "/mulanje-mission-secondary-school.jpg", "/mulanje-mission-primary-school-optimized.jpg",
      "/hero-worship-1037.jpg", "/mulanje-rainbow-hero-768.webp",
    ],
    "community-outreach": [
      "/mulanje-mission-hospital-campus.jpg", "/mulanje-mission-hospital.jpg",
      "/mulanje-mission-nursing-college-detail.jpg", "/mulanje-mission-nursing-college.jpg",
      "/mulanje-rainbow-hero-1254.jpg", "/our-story-1280.jpg", "/hero-worship-768.webp",
      "/mulanje-mission-primary-school-optimized.jpg", "/mulanje-mission-secondary-school.jpg",
      "/hero-worship-768.jpg", "/hero-worship-1037.webp", "/mulanje-rainbow-hero-768.jpg",
    ],
    "youth-families": [
      "/mulanje-mission-primary-school-optimized.jpg", "/mulanje-mission-secondary-school.jpg",
      "/mulanje-mission-nursing-college.jpg", "/hero-worship-1037.webp",
      "/our-story-1280.jpg", "/mulanje-rainbow-hero-1254.jpg",
      "/hero-worship-768.jpg", "/mulanje-mission-hospital-campus.jpg",
      "/mulanje-mission-hospital.jpg", "/mulanje-rainbow-hero-768.webp",
      "/hero-worship-1037.jpg", "/mulanje-mission-nursing-college-detail.jpg",
    ],
    "church-building-history": [
      "/our-story-1280.jpg", "/hero-worship-768.webp", "/hero-worship-1037.webp",
      "/hero-worship-768.jpg", "/mulanje-mission-hospital-campus.jpg",
      "/mulanje-mission-hospital.jpg", "/mulanje-mission-primary-school-optimized.jpg",
      "/mulanje-mission-secondary-school.jpg", "/mulanje-mission-nursing-college.jpg",
      "/mulanje-mission-nursing-college-detail.jpg", "/mulanje-rainbow-hero-1254.jpg",
      "/mulanje-rainbow-hero-768.webp",
    ],
  };
  for (const [index, [slug, title, description, coverUrl]] of folders.entries()) {
    const folder = await prisma.galleryFolder.upsert({
      where: { slug },
      update: { title, description, coverUrl, published: true, sortOrder: folders.length - index },
      create: { slug, title, description, coverUrl, sortOrder: folders.length - index },
    });
    const existingItems = await prisma.galleryItem.findMany({
      where: { folderId: folder.id, kind: "image" },
      select: { url: true },
    });
    const existingUrls = new Set(existingItems.map((item) => item.url));
    const missingPhotos = seededPhotos[slug].filter((url) => !existingUrls.has(url));
    if (missingPhotos.length > 0) {
      await prisma.galleryItem.createMany({
        data: missingPhotos.map((url, photoIndex) => ({
          folderId: folder.id,
          kind: "image",
          url,
          thumbUrl: url,
          caption: `${title} - Mulanje Mission`,
          description: `${title} photo ${photoIndex + 1} from Mulanje Mission.`,
          published: true,
          sortOrder: seededPhotos[slug].length - photoIndex,
        })),
      });
    }
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
