import { PrismaClient } from "../generated/prisma-v3";
import { hashPassword } from "../lib/password";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL ?? "admin@localhost";
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD ?? "ChangeMe!Admin1";

  const existing = await prisma.admin.findUnique({ where: { email } });
  if (!existing) {
    await prisma.admin.create({
      data: {
        email,
        passwordHash: hashPassword(password),
        role: "ADMIN",
      },
    });
    console.log(`Created admin: ${email} (change password in production).`);
  } else {
    console.log(`Admin already exists: ${email}`);
  }

  const count = await prisma.sermonRecording.count();
  if (count === 0) {
    await prisma.sermonRecording.createMany({
      data: [
        {
          title: "Walking in faith",
          preacher: "Parish minister",
          dateLabel: "2026-04-27",
          series: "Living Faith",
          description: "Sample sermon from seed data — replace via admin.",
          audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
          fileSizeLabel: "38 MB",
          durationLabel: "52m",
          sortOrder: 100,
        },
        {
          title: "The power of prayer",
          preacher: "Guest preacher",
          dateLabel: "2026-04-20",
          series: "Spiritual Foundations",
          description: "Sample sermon from seed data.",
          audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
          fileSizeLabel: "41 MB",
          durationLabel: "48m",
          sortOrder: 90,
        },
      ],
    });
    console.log("Seeded sample sermons.");
  }

  const legacySermons = await prisma.sermonRecording.findMany({ where: { postedBy: "Parish admin" }, select: { id: true } });
  for (const sermon of legacySermons) {
    const audit = await prisma.auditLog.findFirst({
      where: { entity: "SermonRecording", entityId: sermon.id, action: "create", adminId: { not: null } },
      orderBy: { createdAt: "asc" },
    });
    if (!audit?.adminId) continue;
    const admin = await prisma.admin.findUnique({ where: { id: audit.adminId }, select: { email: true } });
    if (admin) await prisma.sermonRecording.update({ where: { id: sermon.id }, data: { postedBy: admin.email } });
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

  const leadershipRoles = [
    ["Rev. Moyenda Kanjerwa", "Minister / Moderator (Head of Station)", "Spiritual & Governing Leadership", "Pastoral head of the congregation and chair of Session."],
    ["", "Session Clerk", "Spiritual & Governing Leadership", "Records minutes, keeps membership rolls, and handles official correspondence."],
    ["", "Elders", "Spiritual & Governing Leadership", "Session / Kirk Session members serving as the congregation's governing authority."],
    ["", "Deacons", "Spiritual & Governing Leadership", "The compassion and service arm, visiting the sick, supporting the needy, and organizing outreach."],
    ["", "Church Treasurer", "Administrative & Financial", "Handles day-to-day offerings, collections, and disbursements."],
    ["", "Accountant / Finance Committee Chair", "Administrative & Financial", "Records, reconciles, and reports financial activity separately from the Treasurer."],
    ["", "Property / Trustees Committee", "Administrative & Financial", "Oversees buildings, land, maintenance, and parish property."],
    ["", "Choir Leader(s)", "Ministry & Fellowship Leaders", "Leads the main choir and youth choir where applicable."],
    ["", "Sunday School Superintendent", "Ministry & Fellowship Leaders", "Coordinates Sunday school teaching and Christian education."],
    ["", "Chigwirizano cha Amayi Chairperson", "Ministry & Fellowship Leaders", "Leads the women's guild and its fellowship and service work."],
    ["", "Men's Fellowship Chairperson", "Ministry & Fellowship Leaders", "Coordinates men's fellowship, discipleship, and service."],
    ["", "Youth / Christian Fellowship Leader", "Ministry & Fellowship Leaders", "Supports youth and Christian fellowship activities."],
    ["", "Communications / Media Contact", "Optional Parish Contacts", "Manages parish news, announcements, and public communications."],
    ["", "Prayer Coordinator", "Optional Parish Contacts", "Coordinates prayer requests and connects the prayer inbox with pastoral care."],
  ] as const;
  const legacyLeadership = [
    ["Parish minister", "Minister / Moderator (Head of Station)"],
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
    ["shortName", "Mulanje Mission"], ["legalName", "Church of Central Africa Presbyterian"],
    ["tagline", "Worship rooted in Scripture, community shaped by grace, witness lived in faithful service."],
    ["city", "Mulanje"], ["country", "Malawi"], ["address", "Mulanje, Malawi"], ["phoneDisplay", "+265 997 219 958"], ["email", "info@mulanjeccap.org"], ["sundayMorning", "English service: 6:00 AM – 8:00 AM; Chichewa service: 8:00 AM – 10:00 AM"], ["midweekStudy", "As announced (Bible study and prayer)"],
  ];
  for (const [key, value] of settings) await prisma.siteSetting.upsert({ where: { key }, update: ["phoneDisplay", "shortName", "legalName", "address", "sundayMorning"].includes(key) ? { value } : {}, create: { key, value } });

  const ministries = [
    ["youth", "Youth Ministry", "Users", "Youth from across Mulanje Mission's prayer houses come together for Bible study, fellowship, and service — organized through our Christian Youth Fellowship (CYF) groups.", "Christian Youth Fellowship brings young people from the prayer houses together to grow in faith, serve their communities, and share fellowship.", ["Join your prayer-house's weekly youth Bible study", "Audition for the Youth Choir", "Stand for election to the Steering Committee (Chairperson, Vice-Chair, Secretary, or Treasurer) when terms open", "Attend Presbytery/Synod youth conferences when announced"]],
    ["children", "Children's Ministry", "Baby", "Children across the parish learn Scripture, prayer, and worship through Sunday School, with support from age-group teachers and families.", "The Sunday School Superintendent coordinates the programme, while age-group teachers care for children and the children's choir supports worship. Ask the parish about current classes and schedules.", ["Ask the Sunday School Superintendent about classes and schedules", "Join an age-group Sunday School class", "Help teach or care for a Sunday School class", "Take part in the children's choir when it is meeting"]],
    ["worship", "Worship Ministry", "Music", "Choirs and worship volunteers serve the parish through music, Scripture, prayer, and shared leadership.", "The minister and Session guide worship, with music coordination and the main, women's, and youth choirs supporting services. Readers and other volunteers help lead prayer and Scripture.", ["Speak with a Choir Master about joining a parish choir", "Ask the Music Coordinator about rehearsals and music support", "Volunteer for Scripture reading, prayer, or hospitality", "Help with worship media or technical support where available"]],
    ["women", "Women's Ministry", "Heart", "Chigwirizano cha Amayi brings women together across the parish for spiritual growth, mutual support, fellowship, and service.", "The Chairperson and committee coordinate Chigwirizano cha Amayi, its fellowship, and its service and self-help work. The group is represented to Session through its leadership.", ["Ask the Chairperson how to join and when the group meets", "Take part in prayer, Bible study, and fellowship", "Serve through parish care and community projects", "Support self-help and development work when organized"]],
    ["men", "Men's Ministry", "Users", "Men's Fellowship brings men together for prayer, Bible study, fellowship, and service in parish and community life.", "The Fellowship Chairperson represents the group to Session, while the Prayer and Bible Study Coordinator helps organize discipleship gatherings. Members serve together as needs arise.", ["Ask the Fellowship Chairperson how to join and when the group meets", "Take part in prayer and Bible study", "Serve in parish and community projects", "Support fellowship activities through your time and skills"]],
    ["outreach", "Outreach Ministry", "Globe", "The parish serves neighbours through its diaconate, practical care, and community service.", "Deacons coordinate practical outreach under Session oversight. Contact the Lead Deacon or Outreach Coordinator to learn which local needs and service projects are active.", ["Speak with the Lead Deacon about current outreach needs", "Help with visits and practical care for neighbours", "Join parish community service projects when organized", "Ask about current mission and community-health partnerships"]],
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
    ["mulanje-mission-hospital", "Mulanje Mission Hospital", "hospital", "A mission hospital serving Mulanje and surrounding communities.", "Learn about the hospital's health, pastoral care, and community service work."],
    ["mulanje-mission-nursing-college", "Mulanje Mission Nursing College", "school", "Training nurses and health workers for compassionate service.", "Explore the college's training, community, and Christian service mission."],
    ["mulanje-mission-secondary-school", "Mulanje Mission Community Day Secondary School (Mulanje Mission CDSS)", "school", "A coeducational Community Day Secondary School established in 1990 to serve learners from surrounding villages.", "The school offers Forms One to Four with classrooms, library, computer laboratory, and science laboratory facilities for 450 learners and 18 teachers."],
    ["mulanje-mission-primary-school", "Mulanje Mission Primary School", "school", "A primary school nurturing children through learning and care.", "Learn about the school's foundation of education, community, and faith."],
  ] as const;
  for (const [index, [slug, name, category, description, details]] of institutions.entries()) {
    await prisma.institution.upsert({ where: { slug }, update: {}, create: { slug, name, category, description, details, sortOrder: institutions.length - index } });
  }

  const institutionLeadership = {
    "mulanje-mission-hospital": [
      ["Dr. Andrea Van Acker", "Medical Director", "Clinical leadership", "Provides overall clinical leadership and governance for the hospital and its clinical services."],
      ["Dr. Daniel Chiluzi", "Medical Officer in Charge", "Clinical management", "Leads medical supervision and coordination of patient care and clinical activities."],
      ["Mrs. Tabu Chirwa Gonani", "Principal Nursing Officer", "Nursing leadership", "Oversees nursing standards, teaching coordination, and nursing staff leadership."],
      ["Mr. Richard Nyirenda", "Accountant", "Finance and administration", "Manages institutional accounts, budgets, and financial administration."],
      ["Annie Bwanaisa", "Primary Health Care Coordinator", "Community health delivery", "Coordinates primary health care and community-based health outreach functions."],
      ["Mr. Tikondwe Katumbi", "Human Resource Management Officer", "People and operations", "Supports staffing, employee management, and institutional human resource administration."],
    ],
    "mulanje-mission-nursing-college": [
      ["Vice Principal", "Vice Principal", "College administration", "Supports the Principal and coordinates the day-to-day administration of the college."],
      ["Registrar", "Registrar", "Records and student administration", "Oversees admissions, student records, examinations, and official college documentation."],
      ["Dean", "Dean", "Academic affairs", "Coordinates teaching, learning, student support, and academic standards across the college."],
    ],
    "mulanje-mission-secondary-school": [
      ["Susan Kaunda", "Headteacher", "School leadership", "Provides overall leadership for the school, its staff, learners, and academic programme in line with the school's mission and standards."],
      ["Jeremiah Milanzi", "Deputy Headteacher", "School administration", "Supports the Headteacher and coordinates day-to-day administration, school operations, and learner welfare."],
      ["Gilbert Zidana", "Sciences Head of Department", "Science department leadership", "Leads the science department and supports teaching, learning, and academic standards in the sciences."],
      ["Victor Matunda", "Languages Head of Department", "Languages department leadership", "Coordinates language teaching and promotes academic excellence in literacy, communication, and language studies."],
      ["Phyoka Mhango", "Humanities Head of Department", "Humanities department leadership", "Leads the humanities subjects and strengthens teaching, discipline, and learner development in the social sciences and arts."],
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
    ["worship-sermons", "Worship & sermons", "Lord's Day services, preaching, liturgy, and special worship gatherings.", "https://images.unsplash.com/photo-1438232992991-995b7058bbb3?w=800&h=600&fit=crop&q=80"],
    ["community-outreach", "Community & outreach", "Visits, mercy ministry, community projects, and regional witness.", "https://images.unsplash.com/photo-1529070538774-1843cb3265df?w=800&h=600&fit=crop&q=80"],
    ["youth-families", "Youth & families", "Sunday school, youth events, guilds, and family fellowship.", "https://images.unsplash.com/photo-1544027993-37dbfe43562a?w=800&h=600&fit=crop&q=80"],
  ] as const;
  for (const [index, [slug, title, description, coverUrl]] of folders.entries()) {
    await prisma.galleryFolder.upsert({ where: { slug }, update: {}, create: { slug, title, description, coverUrl, sortOrder: folders.length - index } });
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
