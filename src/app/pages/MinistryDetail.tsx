import { ArrowLeft, ArrowRight, Baby, BookOpen, Globe, Handshake, Heart, Music, UserRound, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router";
import PageHeader from "../components/PageHeader";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";
import { getDefaultMinistryRoles, type MinistryRole } from "../data/ministryRoles";
import { getAdditionalLeadership, LEADERSHIP_ROLES, type LeadershipRole } from "../data/leadership";
import { useSiteSettings } from "../site";
import { apiUrl } from "@/lib/apiBase";

const MINISTRY_DETAILS = {
  youth: {
    name: "Youth Ministry",
    icon: Users,
    summary: "Youth from across Mulanje Mission's prayer houses come together for Bible study, fellowship, and service — organized through our Christian Youth Fellowship (CYF) groups.",
    details: "Christian Youth Fellowship brings young people from the prayer houses together to grow in faith, serve their communities, and share fellowship.",
    activities: [
      "Join your prayer-house's weekly youth Bible study",
      "Audition for the Youth Choir",
      "Stand for election to the Steering Committee (Chairperson, Vice-Chair, Secretary, or Treasurer) when terms open",
      "Attend Presbytery/Synod youth conferences when announced",
    ],
  },
  children: {
    name: "Children's Ministry",
    icon: Baby,
    summary: "Children across the parish learn Scripture, prayer, and worship through Sunday School, with support from age-group teachers and families.",
    details: "The Sunday School Superintendent coordinates the programme, while age-group teachers care for children and the children's choir supports worship. Ask the parish about current classes and schedules.",
    activities: ["Ask the Sunday School Superintendent about classes and schedules", "Join an age-group Sunday School class", "Help teach or care for a Sunday School class", "Take part in the children's choir when it is meeting"],
  },
  worship: {
    name: "Worship Ministry",
    icon: Music,
    summary: "Choirs and worship volunteers serve the parish through music, Scripture, prayer, and shared leadership.",
    details: "The minister and Session guide worship, with music coordination and the main, women's, and youth choirs supporting services. Readers and other volunteers help lead prayer and Scripture.",
    activities: ["Speak with a Choir Master about joining a parish choir", "Ask the Music Coordinator about rehearsals and music support", "Volunteer for Scripture reading, prayer, or hospitality", "Help with worship media or technical support where available"],
  },
  women: {
    name: "Women's Ministry",
    icon: Heart,
    summary: "Chigwirizano cha Amayi brings women together across the parish for spiritual growth, mutual support, fellowship, and service.",
    details: "The Chairperson and committee coordinate Chigwirizano cha Amayi, its fellowship, and its service and self-help work. The group is represented to Session through its leadership.",
    activities: ["Ask the Chairperson how to join and when the group meets", "Take part in prayer, Bible study, and fellowship", "Serve through parish care and community projects", "Support self-help and development work when organized"],
  },
  men: {
    name: "Men's Ministry",
    icon: Users,
    summary: "Men's Fellowship brings men together for prayer, Bible study, fellowship, and service in parish and community life.",
    details: "The Fellowship Chairperson represents the group to Session, while the Prayer and Bible Study Coordinator helps organize discipleship gatherings. Members serve together as needs arise.",
    activities: ["Ask the Fellowship Chairperson how to join and when the group meets", "Take part in prayer and Bible study", "Serve in parish and community projects", "Support fellowship activities through your time and skills"],
  },
  outreach: {
    name: "Outreach Ministry",
    icon: Globe,
    summary: "The parish serves neighbours through its diaconate, practical care, and community service.",
    details: "Deacons coordinate practical outreach under Session oversight. Contact the Lead Deacon or Outreach Coordinator to learn which local needs and service projects are active.",
    activities: ["Speak with the Lead Deacon about current outreach needs", "Help with visits and practical care for neighbours", "Join parish community service projects when organized", "Ask about current mission and community-health partnerships"],
  },
} as const;

type WorshipLeader = LeadershipRole & { category?: string };
type ManagedMinistry = {
  slug: string;
  name: string;
  description: string;
  details: string;
  activities: string;
  rolesCustomized: boolean;
  roles: MinistryRole[];
};

function findDirectoryLeader(slug: string, role: MinistryRole, leaders: WorshipLeader[]) {
  const roleIdentity = `${role.name} ${role.title}`.trim().toLocaleLowerCase();
  const identityMatch = leaders.find((leader) => {
    const name = leader.name?.trim().toLocaleLowerCase() ?? "";
    const title = leader.title.trim().toLocaleLowerCase();
    return (name && roleIdentity.includes(name)) || (title && roleIdentity === title);
  });
  if (identityMatch) return identityMatch;

  if (slug === "worship" && role.key === "adult") {
    return leaders.find((leader) => leader.title.toLowerCase().includes("choir"));
  }
  if (slug === "worship" && role.key === "session") {
    return leaders.find((leader) => leader.title.toLowerCase().includes("minister") || leader.title.toLowerCase().includes("elder"));
  }
  if (slug === "youth" && role.key === "choir") {
    return leaders.find((leader) => leader.title.toLowerCase().includes("choir"));
  }
  if (slug === "children" && role.key === "choir") {
    return leaders.find((leader) => leader.title.toLowerCase().includes("children") && leader.title.toLowerCase().includes("choir"));
  }
  if (slug === "outreach" && role.key === "deacon") {
    return leaders.find((leader) => leader.title.toLowerCase().includes("deacon"));
  }
  return undefined;
}

export default function MinistryDetail() {
  const SITE = useSiteSettings();
  const { ministrySlug } = useParams();
  const fallback = ministrySlug ? MINISTRY_DETAILS[ministrySlug as keyof typeof MINISTRY_DETAILS] : undefined;
  const [managed, setManaged] = useState<ManagedMinistry>();
  const [leadershipPagePeople, setLeadershipPagePeople] = useState<WorshipLeader[]>(getAdditionalLeadership(LEADERSHIP_ROLES));

  useEffect(() => {
    if (!ministrySlug) return;
    fetch(apiUrl("/api/public/ministries"))
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("ministries")))
      .then((data: { items: ManagedMinistry[] }) => {
        const item = data.items.find((value) => value.slug === ministrySlug);
        if (item) setManaged(item);
      })
      .catch(() => undefined);
  }, [ministrySlug]);

  useEffect(() => {
    if (!ministrySlug || !["worship", "youth", "children", "women", "men", "outreach"].includes(ministrySlug)) return;
    fetch(apiUrl("/api/public/leadership"))
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("leadership")))
      .then((data: { items: WorshipLeader[] }) => setLeadershipPagePeople(getAdditionalLeadership(data.items)))
      .catch(() => undefined);
  }, [ministrySlug]);

  if (!fallback) return <Navigate to="/ministries" replace />;

  const isYouthMinistry = ministrySlug === "youth";
  const isChildrenMinistry = ministrySlug === "children";
  const isWorshipMinistry = ministrySlug === "worship";
  const isWomenMinistry = ministrySlug === "women";
  const isMenMinistry = ministrySlug === "men";
  const isOutreachMinistry = ministrySlug === "outreach";
  const hasManagedActivities = Boolean(managed?.activities.trim());
  const useFallbackContent = isYouthMinistry || isChildrenMinistry || isWorshipMinistry || isWomenMinistry || isMenMinistry || isOutreachMinistry || !hasManagedActivities;
  const ministry = managed
    ? {
      name: managed.name,
      icon: fallback.icon,
      summary: useFallbackContent ? fallback.summary : managed.description,
      details: useFallbackContent ? fallback.details : managed.details,
      activities: useFallbackContent ? fallback.activities : managed.activities.split("\n").map((value) => value.trim()).filter(Boolean),
    }
    : fallback;
  const ministryRoles = managed?.rolesCustomized
    ? managed.roles
    : getDefaultMinistryRoles(ministrySlug ?? "");
  const orderedRoles = isWorshipMinistry
    ? [...ministryRoles].sort((first, second) => Number(second.key === "session") - Number(first.key === "session"))
    : ministryRoles;
  const roles = orderedRoles.filter((role) => !findDirectoryLeader(ministrySlug ?? "", role, leadershipPagePeople));
  const Icon = ministry.icon;
  const isStructuredMinistry = Boolean(ministrySlug && Object.hasOwn(MINISTRY_DETAILS, ministrySlug));

  return (
    <div>
      <PageHeader
        title={ministry.name}
        subtitle={ministry.summary}
        imageUrl={PAGE_HEADER_IMAGES.ministries}
        eyebrow={
          <Link to="/ministries" className="inline-flex items-center gap-2 text-sm text-amber-100 transition-colors hover:text-white">
            <ArrowLeft className="size-4" aria-hidden />
            Back to Ministries
          </Link>
        }
      />
      <section className="bg-white py-16">
        <div className={`mx-auto px-4 sm:px-6 lg:px-8 ${isStructuredMinistry ? "max-w-7xl" : "max-w-5xl"}`}>
          <div className={`grid items-start gap-10 ${isStructuredMinistry ? "grid-cols-1" : "md:grid-cols-[1.2fr_0.8fr]"}`}>
            <div>
              {isWorshipMinistry ? (
                <div className="space-y-10">
                  <section>
                    <h2 className="mb-4 text-xl font-semibold text-slate-900">What We Do</h2>
                    <p className="mb-5 text-lg leading-relaxed text-slate-700">
                      Worship Ministry brings music, Scripture, and prayer together in every service — led by the minister, supported by a network of choirs and volunteers who each bring their own voice to worship.
                    </p>
                    <ul className="space-y-4">
                      <li className="flex items-start gap-3 text-slate-700"><BookOpen className="mt-1 size-5 shrink-0 text-orange-700" aria-hidden /><span><strong className="text-slate-900">Leading the Liturgy</strong> — The minister leads the order of service as part of pastoral ministry, with Session oversight.</span></li>
                      <li className="flex items-start gap-3 text-slate-700"><Music className="mt-1 size-5 shrink-0 text-orange-700" aria-hidden /><span><strong className="text-slate-900">Choir Ministry</strong> — The Main/Adult, Women&apos;s, and Youth Choirs each rehearse and lead music, rotating across services.</span></li>
                      <li className="flex items-start gap-3 text-slate-700"><BookOpen className="mt-1 size-5 shrink-0 text-orange-700" aria-hidden /><span><strong className="text-slate-900">Scripture &amp; Prayer</strong> — Volunteer readers lead Scripture readings and prayers, broadening participation beyond the choirs.</span></li>
                      <li className="flex items-start gap-3 text-slate-700"><Handshake className="mt-1 size-5 shrink-0 text-orange-700" aria-hidden /><span><strong className="text-slate-900">Music Coordination</strong> — A dedicated coordinator plans rehearsal schedules and supports communication between the choirs and minister.</span></li>
                    </ul>
                  </section>

                  <section className="border-t border-slate-200 pt-8">
                    <h2 className="mb-4 text-xl font-semibold text-slate-900">Who We Are</h2>
                    <p className="mb-5 leading-relaxed text-slate-700">
                      Worship Ministry includes several groups that serve independently day to day and are accountable to the minister and Session.
                    </p>
                    <ul className="space-y-3 text-slate-700">
                      <li><strong className="text-slate-900">Led by:</strong> The minister, Rev. Moyenda Kanjerwa, who holds overall worship responsibility, approves choir schedules, and guides hymn use in services.</li>
                      <li><strong className="text-slate-900">Coordinated by:</strong> A Music/Worship Coordinator, supporting planning and communication across the choirs.</li>
                      <li><strong className="text-slate-900">Run by:</strong> Main/Adult, Women&apos;s, and Youth Choir Masters, each leading their own choir in parallel.</li>
                      <li><strong className="text-slate-900">How we serve:</strong> Worship is supported by volunteers, with choir leadership as a key recognized role. Blantyre Synod&apos;s Music Department provides wider music training.</li>
                    </ul>
                  </section>

                  <section className="border-t border-slate-200 pt-8">
                    <h2 className="mb-4 text-xl font-semibold text-slate-900">How to Get Involved</h2>
                    <h3 className="mb-2 text-lg font-semibold text-slate-900">To join a choir</h3>
                    <p className="mb-5 leading-relaxed text-slate-700">
                      Speak with the Choir Master of the group you&apos;re interested in — Main/Adult, Women&apos;s, or Youth. No formal qualification is required beyond a willingness to rehearse and serve.
                    </p>
                    <h3 className="mb-2 text-lg font-semibold text-slate-900">To read Scripture or lead prayer</h3>
                    <ul className="mb-5 list-disc space-y-2 pl-6 text-slate-700">
                      <li>Comfort speaking in front of the congregation</li>
                      <li>Good standing within the church</li>
                      <li>Coordinate with the minister or an elder about scheduling</li>
                    </ul>
                    <h3 className="mb-2 text-lg font-semibold text-slate-900">To help with worship media or technical support</h3>
                    <p className="mb-5 leading-relaxed text-slate-700">
                      Volunteers with relevant sound, recording, or technical skills are welcome to ask the parish about current needs.
                    </p>
                    <h3 className="mb-2 text-lg font-semibold text-slate-900">To become a Choir Master</h3>
                    <p className="leading-relaxed text-slate-700">
                      Choir Masters are often recognized through musical leadership within a choir before being asked to lead. Further training may be available through Blantyre Synod&apos;s Music Department.
                    </p>
                  </section>

                  <section className="border-t border-slate-200 pt-8">
                    <h2 className="mb-4 text-xl font-semibold text-slate-900">Growing Beyond Worship Ministry</h2>
                    <p className="mb-5 leading-relaxed text-slate-700">
                      Worship Ministry connects to many parts of congregational life. People can grow into new ways of serving over time:
                    </p>
                    <div className="mb-6 flex flex-wrap items-center justify-center gap-2 rounded-lg bg-orange-50 p-4 text-center text-sm font-semibold text-orange-900">
                      <span>JOIN A CHOIR</span><ArrowRight className="size-4" aria-hidden />
                      <span>LEAD WITHIN YOUR CHOIR</span><ArrowRight className="size-4" aria-hidden />
                      <span>BECOME A CHOIR MASTER</span><ArrowRight className="size-4" aria-hidden />
                      <span>SYNOD MUSIC DEPARTMENT TRAINING</span>
                    </div>
                    <ul className="mb-6 space-y-3 leading-relaxed text-slate-700">
                      <li><strong className="text-slate-900">Starting in Youth Choir</strong> → Singers may grow into the Main/Adult Choir as they move out of youth ministry age.</li>
                      <li><strong className="text-slate-900">Demonstrated musical leadership</strong> → Can be a path toward becoming a Choir Master for a group someone has served in.</li>
                      <li><strong className="text-slate-900">Further music training</strong> → Blantyre Synod&apos;s Music Department offers a connection to wider choir-director training.</li>
                      <li><strong className="text-slate-900">Scripture readers and prayer leaders</strong> → Trusted service helps the congregation recognize people&apos;s gifts and may lead to later consideration for Elder or Deacon nomination.</li>
                    </ul>
                    <blockquote className="rounded-lg border-l-4 border-orange-500 bg-orange-50 p-5 leading-relaxed text-slate-700">
                      <strong className="text-slate-900">Did you know?</strong> Choral music is an important part of worship across Blantyre Synod, and Mulanje Mission&apos;s choirs contribute to that wider tradition.
                    </blockquote>
                  </section>
                </div>
              ) : !isYouthMinistry && !isChildrenMinistry && !isWomenMinistry && !isMenMinistry && !isOutreachMinistry ? (
                <>
                  <Icon className="mb-5 size-14 text-orange-700" aria-hidden />
                  <h2 className="mb-5 text-xl font-semibold text-slate-900">Grow and serve with us</h2>
                  <p className="text-lg leading-relaxed text-slate-700">{ministry.details}</p>
                </>
              ) : isYouthMinistry ? (
                <div className="space-y-10">
                  <section>
                    <h2 className="mb-4 text-xl font-semibold text-slate-900">What We Do</h2>
                    <p className="mb-5 text-lg leading-relaxed text-slate-700">
                      Christian Youth Fellowship (CYF) is how young people at Mulanje Mission grow in faith together, serve their community, and build the leadership skills that carry forward into the wider life of the church.
                    </p>
                    <ul className="space-y-4">
                      <li className="flex items-start gap-3 text-slate-700"><BookOpen className="mt-1 size-5 shrink-0 text-orange-700" aria-hidden /><span><strong className="text-slate-900">Weekly Bible Study</strong> — Each prayer-house&apos;s CYF group meets weekly for Scripture study and fellowship, led by its own Prayer-House Youth Group Leader.</span></li>
                      <li className="flex items-start gap-3 text-slate-700"><Music className="mt-1 size-5 shrink-0 text-orange-700" aria-hidden /><span><strong className="text-slate-900">Worship Participation</strong> — The Youth Choir leads music during select services, giving young voices a real place in congregational worship.</span></li>
                      <li className="flex items-start gap-3 text-slate-700"><Handshake className="mt-1 size-5 shrink-0 text-orange-700" aria-hidden /><span><strong className="text-slate-900">Community Service</strong> — Organized outreach into the wider community, including recent work supporting families around Linje.</span></li>
                      <li className="flex items-start gap-3 text-slate-700"><Globe className="mt-1 size-5 shrink-0 text-orange-700" aria-hidden /><span><strong className="text-slate-900">Conferences &amp; Training</strong> — Youth attend Presbytery and Synod-level conferences when announced, connecting Mulanje Mission&apos;s youth to the wider CCAP family.</span></li>
                      <li className="flex items-start gap-3 text-slate-700"><Users className="mt-1 size-5 shrink-0 text-orange-700" aria-hidden /><span><strong className="text-slate-900">Leadership Development</strong> — Serving on the Steering Committee isn&apos;t just administration — it&apos;s where many future church leaders get their start.</span></li>
                    </ul>
                  </section>

                  <section className="border-t border-slate-200 pt-8">
                    <h2 className="mb-4 text-xl font-semibold text-slate-900">Who We Are</h2>
                    <p className="mb-5 leading-relaxed text-slate-700">
                      CYF isn&apos;t one single youth group — it&apos;s a network of local groups, one per prayer-house, each with its own character and leadership, all connected under a shared congregational Steering Committee.
                    </p>
                    <ul className="space-y-3 text-slate-700">
                      <li><strong className="text-slate-900">Age range:</strong> Youth ministry at Mulanje Mission welcomes teens through young adults, reflecting the broader CCAP understanding of “youth” as extending well past the teenage years.</li>
                      <li><strong className="text-slate-900">Structure:</strong> Organized by prayer-house, not as one parish-wide group — each has its own weekly rhythm.</li>
                      <li><strong className="text-slate-900">Governance:</strong> Led by an elected Steering Committee (Chairperson, Vice-Chairperson, Secretary, Treasurer), elected from among the youth themselves.</li>
                      <li><strong className="text-slate-900">Connection upward:</strong> Linked to the Blantyre Synod Youth Department, which coordinates regional conferences and training.</li>
                    </ul>
                  </section>

                  <section className="border-t border-slate-200 pt-8">
                    <h2 className="mb-4 text-xl font-semibold text-slate-900">How to Get Involved</h2>
                    <h3 className="mb-2 text-lg font-semibold text-slate-900">To join a CYF group</h3>
                    <p className="mb-5 leading-relaxed text-slate-700">
                      Simply be a member of, or regular attendee at, Mulanje Mission within the applicable age range. No formal qualification is needed — CYF is open participation by design.
                    </p>
                    <h3 className="mb-2 text-lg font-semibold text-slate-900">To serve on the Steering Committee or as a Prayer-House Group Leader</h3>
                    <ul className="mb-5 list-disc space-y-2 pl-6 text-slate-700">
                      <li>Regular attendance and demonstrated commitment to the fellowship</li>
                      <li>Good standing within the congregation</li>
                      <li>Elected by fellow youth members (Steering Committee roles) or appointed with elder oversight (Group Leader roles)</li>
                    </ul>
                    <h3 className="mb-2 text-lg font-semibold text-slate-900">To lead the Youth Choir</h3>
                    <p className="leading-relaxed text-slate-700">
                      Recognized musical ability and a heart for leading others in worship — Youth Choir Masters are typically identified informally before being asked to take on the role.
                    </p>
                  </section>

                  <section className="border-t border-slate-200 pt-8">
                    <h2 className="mb-4 text-xl font-semibold text-slate-900">Growing Beyond Youth Ministry</h2>
                    <p className="mb-5 leading-relaxed text-slate-700">
                      CYF isn&apos;t a dead end — it&apos;s a training ground for the congregation&apos;s future leadership. Here&apos;s where that journey often leads:
                    </p>
                    <div className="mb-6 flex flex-wrap items-center justify-center gap-2 rounded-lg bg-orange-50 p-4 text-center text-sm font-semibold text-orange-900">
                      <span>JOIN A CYF GROUP</span><ArrowRight className="size-4" aria-hidden />
                      <span>SERVE IN A ROLE</span><ArrowRight className="size-4" aria-hidden />
                      <span>LEAD THE STEERING COMMITTEE</span><ArrowRight className="size-4" aria-hidden />
                      <span>TRANSITION TO ADULT MINISTRY</span>
                    </div>
                    <ul className="mb-6 space-y-3 leading-relaxed text-slate-700">
                      <li><strong className="text-slate-900">Aging out of CYF</strong> → Many move into <Link to="/ministries/men" className="font-medium text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-950">Men&apos;s Ministry</Link> or <Link to="/ministries/women" className="font-medium text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-950">Chigwirizano cha Amayi (Women&apos;s Ministry)</Link> as they enter adult fellowship life.</li>
                      <li><strong className="text-slate-900">Demonstrated leadership in CYF</strong> → Committee service and representing youth to Session build experience that can support future Elder or Deacon nomination.</li>
                      <li><strong className="text-slate-900">Strong musical gifts from Youth Choir</strong> → A possible path toward leading the Main Adult Choir or formal training through Blantyre Synod&apos;s Music Department.</li>
                      <li><strong className="text-slate-900">Exceptional, committed leadership</strong> → May lead to consideration by the Synod Youth Department for appointment as a Youth Worker, coordinating youth ministry across congregations.</li>
                    </ul>
                    <blockquote className="rounded-lg border-l-4 border-orange-500 bg-orange-50 p-5 leading-relaxed text-slate-700">
                      <strong className="text-slate-900">Did you know?</strong> Across CCAP, many of today&apos;s elders, deacons, and choir leaders began their service as young people in CYF — this is where the next generation of Mulanje Mission&apos;s leadership is already being formed.
                    </blockquote>
                  </section>
                </div>
              ) : isChildrenMinistry ? (
                <div className="space-y-10">
                  <section>
                    <h2 className="mb-4 text-xl font-semibold text-slate-900">What We Do</h2>
                    <p className="mb-5 text-lg leading-relaxed text-slate-700">
                      Children&apos;s Ministry gives the youngest members of Mulanje Mission a place to learn, belong, and begin their own walk of faith — built around weekly Sunday School, seasonal programs, and worship through music.
                    </p>
                    <ul className="space-y-4">
                      <li className="flex items-start gap-3 text-slate-700"><BookOpen className="mt-1 size-5 shrink-0 text-orange-700" aria-hidden /><span><strong className="text-slate-900">Sunday School Classes</strong> — Age-grouped classes (toddlers/preschool, early primary, upper primary) meet weekly, each with its own dedicated teacher.</span></li>
                      <li className="flex items-start gap-3 text-slate-700"><Users className="mt-1 size-5 shrink-0 text-orange-700" aria-hidden /><span><strong className="text-slate-900">Vacation Bible School (VBS)</strong> — A concentrated, holiday-period program with its own coordinator, offering activities, Bible teaching, and fellowship outside the regular weekly schedule.</span></li>
                      <li className="flex items-start gap-3 text-slate-700"><Music className="mt-1 size-5 shrink-0 text-orange-700" aria-hidden /><span><strong className="text-slate-900">Children&apos;s Choir</strong> — Gives children an active role in congregational worship, led by the Children&apos;s Choir Director.</span></li>
                      <li className="flex items-start gap-3 text-slate-700"><Handshake className="mt-1 size-5 shrink-0 text-orange-700" aria-hidden /><span><strong className="text-slate-900">Family Involvement</strong> — Parents and families are encouraged to stay engaged in what their children are learning, not just drop them off.</span></li>
                    </ul>
                  </section>

                  <section className="border-t border-slate-200 pt-8">
                    <h2 className="mb-4 text-xl font-semibold text-slate-900">Who We Are</h2>
                    <p className="mb-5 leading-relaxed text-slate-700">
                      Children&apos;s Ministry at Mulanje Mission is coordinated centrally and supported by volunteer teachers, each responsible for a specific age group.
                    </p>
                    <ul className="space-y-3 text-slate-700">
                      <li><strong className="text-slate-900">Led by:</strong> A Sunday School Chair/Superintendent, who oversees the program and plans the annual curriculum.</li>
                      <li><strong className="text-slate-900">Taught by:</strong> Age-Group Class Teachers, each caring for an age band such as toddlers, early primary, or upper primary.</li>
                      <li><strong className="text-slate-900">Supported by:</strong> A VBS Coordinator for the holiday-season program and a Children&apos;s Choir Director for musical worship.</li>
                    </ul>
                    <p className="mt-5 rounded-lg border border-orange-200 bg-orange-50 p-5 leading-relaxed text-slate-700">
                      Children&apos;s programs vary between congregations. A staffed, age-grouped Sunday School reflects a commitment to children&apos;s spiritual formation and Christian education.
                    </p>
                  </section>

                  <section className="border-t border-slate-200 pt-8">
                    <h2 className="mb-4 text-xl font-semibold text-slate-900">How to Get Involved</h2>
                    <h3 className="mb-2 text-lg font-semibold text-slate-900">To enroll a child</h3>
                    <p className="mb-5 leading-relaxed text-slate-700">
                      Bring them to Sunday School. Ask the parish office or Sunday School Superintendent about current class times and age groupings.
                    </p>
                    <h3 className="mb-2 text-lg font-semibold text-slate-900">To teach or help with a class</h3>
                    <ul className="mb-5 list-disc space-y-2 pl-6 text-slate-700">
                      <li>A heart for working with children and patience for the age group you&apos;d serve</li>
                      <li>Willingness to commit to a regular weekly schedule</li>
                      <li>Good standing within the congregation</li>
                    </ul>
                    <h3 className="mb-2 text-lg font-semibold text-slate-900">To coordinate VBS</h3>
                    <p className="mb-5 leading-relaxed text-slate-700">
                      Organizational ability and willingness to plan a concentrated, multi-day program during school holidays. The coordinator often works alongside the Sunday School Superintendent.
                    </p>
                    <h3 className="mb-2 text-lg font-semibold text-slate-900">To lead the Children&apos;s Choir</h3>
                    <p className="leading-relaxed text-slate-700">
                      A love of music and comfort guiding young voices. Children&apos;s Choir Directors are usually identified informally before being asked to take on the role.
                    </p>
                  </section>

                  <section className="border-t border-slate-200 pt-8">
                    <h2 className="mb-4 text-xl font-semibold text-slate-900">Growing Beyond Children&apos;s Ministry</h2>
                    <p className="mb-5 leading-relaxed text-slate-700">
                      Children&apos;s Ministry is the first step in a longer journey through the life of the church. Here&apos;s where it can lead:
                    </p>
                    <div className="mb-6 flex flex-wrap items-center justify-center gap-2 rounded-lg bg-orange-50 p-4 text-center text-sm font-semibold text-orange-900">
                      <span>SUNDAY SCHOOL</span><ArrowRight className="size-4" aria-hidden />
                      <Link to="/ministries/youth" className="underline decoration-orange-400 underline-offset-2 hover:text-orange-700">CHRISTIAN YOUTH FELLOWSHIP (CYF)</Link><ArrowRight className="size-4" aria-hidden />
                      <span>ADULT MINISTRY</span><ArrowRight className="size-4" aria-hidden />
                      <span>CHURCH LEADERSHIP</span>
                    </div>
                    <ul className="mb-6 space-y-3 leading-relaxed text-slate-700">
                      <li><strong className="text-slate-900">Growing out of Sunday School age</strong> → Children can transition into <Link to="/ministries/youth" className="font-medium text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-950">Youth Ministry&apos;s Christian Youth Fellowship (CYF)</Link> groups.</li>
                      <li><strong className="text-slate-900">Strong early musical involvement</strong> → Children&apos;s Choir members may move on to the Youth Choir and later the Main Adult Choir as their voices and confidence grow.</li>
                      <li><strong className="text-slate-900">Teachers grow too</strong> → Sunday School teaching can be a meaningful first leadership role and may support later service in the congregation.</li>
                    </ul>
                    <blockquote className="rounded-lg border-l-4 border-orange-500 bg-orange-50 p-5 leading-relaxed text-slate-700">
                      <strong className="text-slate-900">Did you know?</strong> The faith foundation children build in Sunday School shapes the leaders Mulanje Mission will have for generations — today&apos;s youngest learners are tomorrow&apos;s choir members, teachers, and church leaders.
                    </blockquote>
                  </section>
                </div>
              ) : isWomenMinistry ? (
                <div className="space-y-10">
                  <section>
                    <h2 className="mb-4 text-xl font-semibold text-slate-900">What We Do</h2>
                    <p className="mb-5 text-lg leading-relaxed text-slate-700">
                      Chigwirizano cha Amayi brings women together for fellowship, spiritual growth, mutual support, and sustained service to the parish and wider community.
                    </p>
                    <ul className="space-y-4">
                      <li className="flex items-start gap-3 text-slate-700"><BookOpen className="mt-1 size-5 shrink-0 text-orange-700" aria-hidden /><span><strong className="text-slate-900">Evangelism &amp; Bible Study</strong> — Gather for Scripture study, prayer, and sharing faith within the community.</span></li>
                      <li className="flex items-start gap-3 text-slate-700"><Heart className="mt-1 size-5 shrink-0 text-orange-700" aria-hidden /><span><strong className="text-slate-900">Visiting the Sick &amp; Elderly</strong> — Offer care and companionship to members and neighbours who are unwell or older.</span></li>
                      <li className="flex items-start gap-3 text-slate-700"><Handshake className="mt-1 size-5 shrink-0 text-orange-700" aria-hidden /><span><strong className="text-slate-900">Comforting the Bereaved</strong> — Support families through funerals and times of grief.</span></li>
                      <li className="flex items-start gap-3 text-slate-700"><Users className="mt-1 size-5 shrink-0 text-orange-700" aria-hidden /><span><strong className="text-slate-900">Counseling &amp; Mutual Support</strong> — Women support one another through life&apos;s challenges in a faith-centered community.</span></li>
                      <li className="flex items-start gap-3 text-slate-700"><Globe className="mt-1 size-5 shrink-0 text-orange-700" aria-hidden /><span><strong className="text-slate-900">Development &amp; Self-Help Projects</strong> — Organize local initiatives, with development funds tracked separately from general fellowship finances.</span></li>
                    </ul>
                  </section>

                  <section className="border-t border-slate-200 pt-8">
                    <h2 className="mb-4 text-xl font-semibold text-slate-900">Who We Are</h2>
                    <p className="mb-5 leading-relaxed text-slate-700">
                      Chigwirizano cha Amayi is organized through an executive committee that supports fellowship, service, and development work.
                    </p>
                    <ul className="space-y-3 text-slate-700">
                      <li><strong className="text-slate-900">Led by:</strong> A Chairperson, who represents the group to Session and the wider parish.</li>
                      <li><strong className="text-slate-900">Executive committee:</strong> Vice Chairperson, Secretary, Vice Secretary, Treasurer, Vice Treasurer, Development Treasurer, and committee members.</li>
                      <li><strong className="text-slate-900">Connected upward:</strong> The group participates in wider church structures; ask the parish about current Synod-level coordination.</li>
                      <li><strong className="text-slate-900">Identity:</strong> Members may wear the group&apos;s distinctive uniform at services and official functions. Ask the Chairperson about current dress guidance.</li>
                    </ul>
                  </section>

                  <section className="border-t border-slate-200 pt-8">
                    <h2 className="mb-4 text-xl font-semibold text-slate-900">How to Get Involved</h2>
                    <h3 className="mb-2 text-lg font-semibold text-slate-900">To join Chigwirizano cha Amayi</h3>
                    <p className="mb-5 leading-relaxed text-slate-700">
                      Speak with the Chairperson to learn about meeting times and participation. Ask about any current membership contributions and how they support the group.
                    </p>
                    <h3 className="mb-2 text-lg font-semibold text-slate-900">To serve on the executive committee</h3>
                    <ul className="mb-5 list-disc space-y-2 pl-6 text-slate-700">
                      <li>Active, regular involvement in the group&apos;s activities</li>
                      <li>Good standing within the congregation</li>
                      <li>Election by fellow members when a role opens</li>
                    </ul>
                    <h3 className="mb-2 text-lg font-semibold text-slate-900">To support development projects</h3>
                    <p className="leading-relaxed text-slate-700">
                      Skills in small business, savings groups, or community development can support the group&apos;s self-help initiatives. Speak with the Development Treasurer about current projects and needs.
                    </p>
                  </section>

                  <section className="border-t border-slate-200 pt-8">
                    <h2 className="mb-4 text-xl font-semibold text-slate-900">Growing Beyond Local Membership</h2>
                    <p className="mb-5 leading-relaxed text-slate-700">
                      Chigwirizano cha Amayi connects local fellowship with the wider life of the church. Participation can lead to greater service and responsibility:
                    </p>
                    <div className="mb-6 flex flex-wrap items-center justify-center gap-2 rounded-lg bg-orange-50 p-4 text-center text-sm font-semibold text-orange-900">
                      <span>JOIN THE GROUP</span><ArrowRight className="size-4" aria-hidden />
                      <span>SERVE ON THE COMMITTEE</span><ArrowRight className="size-4" aria-hidden />
                      <span>CHAIRPERSON</span><ArrowRight className="size-4" aria-hidden />
                      <span>WIDER CHURCH SERVICE</span>
                    </div>
                    <ul className="mb-6 space-y-3 leading-relaxed text-slate-700">
                      <li><strong className="text-slate-900">Active members</strong> → May be elected to the executive committee and take responsibility for the group&apos;s work.</li>
                      <li><strong className="text-slate-900">Committee leadership</strong> → The Chairperson represents the group to Session and the wider parish.</li>
                      <li><strong className="text-slate-900">Wider church leadership</strong> → Church policies and practices can vary across CCAP synods and change over time. Ask parish and Synod leadership about current opportunities and eligibility for service.</li>
                    </ul>
                    <blockquote className="rounded-lg border-l-4 border-orange-500 bg-orange-50 p-5 leading-relaxed text-slate-700">
                      <strong className="text-slate-900">Did you know?</strong> Chigwirizano cha Amayi provides a structured place for women to serve, lead, and support one another through the life of the church.
                    </blockquote>
                  </section>
                </div>
              ) : isMenMinistry ? (
                <div className="space-y-10">
                  <section>
                    <h2 className="mb-4 text-xl font-semibold text-slate-900">What We Do</h2>
                    <p className="mb-5 text-lg leading-relaxed text-slate-700">
                      Men&apos;s Fellowship brings men together for prayer, Bible study, fellowship, and service in parish and community life.
                    </p>
                    <ul className="space-y-4">
                      <li className="flex items-start gap-3 text-slate-700"><Heart className="mt-1 size-5 shrink-0 text-orange-700" aria-hidden /><span><strong className="text-slate-900">Prayer Breakfasts</strong> — Gather for prayer, fellowship, and a shared meal.</span></li>
                      <li className="flex items-start gap-3 text-slate-700"><BookOpen className="mt-1 size-5 shrink-0 text-orange-700" aria-hidden /><span><strong className="text-slate-900">Prayer &amp; Bible Study</strong> — Meet to pray and study Scripture, with the Prayer/Bible Study Coordinator helping organize regular gatherings.</span></li>
                      <li className="flex items-start gap-3 text-slate-700"><Handshake className="mt-1 size-5 shrink-0 text-orange-700" aria-hidden /><span><strong className="text-slate-900">Service Projects</strong> — Serve the parish and wider community as needs arise.</span></li>
                      <li className="flex items-start gap-3 text-slate-700"><Users className="mt-1 size-5 shrink-0 text-orange-700" aria-hidden /><span><strong className="text-slate-900">Fellowship &amp; Mutual Support</strong> — Encourage and support one another through life&apos;s challenges.</span></li>
                    </ul>
                  </section>

                  <section className="border-t border-slate-200 pt-8">
                    <h2 className="mb-4 text-xl font-semibold text-slate-900">Who We Are</h2>
                    <p className="mb-5 leading-relaxed text-slate-700">
                      Men&apos;s Fellowship is organized locally at Mulanje Mission, with members sharing responsibility for fellowship, prayer, and service.
                    </p>
                    <ul className="space-y-3 text-slate-700">
                      <li><strong className="text-slate-900">Led by:</strong> A Fellowship Chairperson, who represents the group to Session and the wider parish.</li>
                      <li><strong className="text-slate-900">Day-to-day coordination:</strong> The Prayer/Bible Study Coordinator helps organize prayer breakfasts and weekday gatherings.</li>
                      <li><strong className="text-slate-900">Supporting roles:</strong> A Secretary supports records and correspondence, while a Treasurer helps manage group contributions.</li>
                      <li><strong className="text-slate-900">Local structure:</strong> Roles and meeting arrangements may develop over time. Contact the parish office or Fellowship Chairperson for current details.</li>
                    </ul>
                  </section>

                  <section className="border-t border-slate-200 pt-8">
                    <h2 className="mb-4 text-xl font-semibold text-slate-900">How to Get Involved</h2>
                    <h3 className="mb-2 text-lg font-semibold text-slate-900">To join Men&apos;s Fellowship</h3>
                    <p className="mb-5 leading-relaxed text-slate-700">
                      Speak with the Fellowship Chairperson about meeting times. Prayer breakfasts and Bible study gatherings are good ways to get started.
                    </p>
                    <h3 className="mb-2 text-lg font-semibold text-slate-900">To help coordinate prayer or Bible study</h3>
                    <ul className="mb-5 list-disc space-y-2 pl-6 text-slate-700">
                      <li>A heart for discipleship and consistency in serving</li>
                      <li>Willingness to help organize as well as participate</li>
                      <li>Good standing within the congregation</li>
                    </ul>
                    <h3 className="mb-2 text-lg font-semibold text-slate-900">To serve as Secretary or Treasurer</h3>
                    <ul className="list-disc space-y-2 pl-6 text-slate-700">
                      <li>Willingness to support the group&apos;s records, correspondence, or finances</li>
                      <li>Trustworthiness and accountability in carrying out the role</li>
                    </ul>
                  </section>

                  <section className="border-t border-slate-200 pt-8">
                    <h2 className="mb-4 text-xl font-semibold text-slate-900">Growing Beyond Men&apos;s Ministry</h2>
                    <p className="mb-5 leading-relaxed text-slate-700">
                      Men&apos;s Fellowship offers opportunities to grow in faith, serve others, and take on greater responsibility in the congregation.
                    </p>
                    <div className="mb-6 flex flex-wrap items-center justify-center gap-2 rounded-lg bg-orange-50 p-4 text-center text-sm font-semibold text-orange-900">
                      <span>JOIN THE FELLOWSHIP</span><ArrowRight className="size-4" aria-hidden />
                      <span>COORDINATE PRAYER &amp; BIBLE STUDY</span><ArrowRight className="size-4" aria-hidden />
                      <span>SERVE THE CONGREGATION</span><ArrowRight className="size-4" aria-hidden />
                      <span>CONSIDER FURTHER CHURCH SERVICE</span>
                    </div>
                    <ul className="mb-6 space-y-3 leading-relaxed text-slate-700">
                      <li><strong className="text-slate-900">Active fellowship members</strong> → Consistent service in prayer, Bible study, and parish activities helps members discern where their gifts can be used.</li>
                      <li><strong className="text-slate-900">Coordinators and organizers</strong> → Taking initiative builds practical leadership experience that can support wider service in the congregation.</li>
                      <li><strong className="text-slate-900">Further church leadership</strong> → Speak with the minister or an elder about current opportunities, discernment, and requirements for service in church leadership.</li>
                    </ul>
                    <blockquote className="rounded-lg border-l-4 border-orange-500 bg-orange-50 p-5 leading-relaxed text-slate-700">
                      <strong className="text-slate-900">Did you know?</strong> Prayer, fellowship, and practical service are valuable ways to strengthen both the congregation and the wider community.
                    </blockquote>
                  </section>
                </div>
              ) : (
                <div className="space-y-10">
                  <section>
                    <h2 className="mb-4 text-xl font-semibold text-slate-900">What We Do</h2>
                    <p className="mb-5 text-lg leading-relaxed text-slate-700">
                      Outreach Ministry puts the parish&apos;s care into action through the diaconate, practical support, and service alongside neighbours.
                    </p>
                    <ul className="space-y-4">
                      <li className="flex items-start gap-3 text-slate-700"><Heart className="mt-1 size-5 shrink-0 text-orange-700" aria-hidden /><span><strong className="text-slate-900">Food Pantry &amp; Mercy Ministry</strong> — Support food donations, storage, and distribution to households in need where this service is available.</span></li>
                      <li className="flex items-start gap-3 text-slate-700"><Handshake className="mt-1 size-5 shrink-0 text-orange-700" aria-hidden /><span><strong className="text-slate-900">Visiting the Sick &amp; Needy</strong> — Offer practical care and companionship to neighbours facing illness or hardship.</span></li>
                      <li className="flex items-start gap-3 text-slate-700"><Users className="mt-1 size-5 shrink-0 text-orange-700" aria-hidden /><span><strong className="text-slate-900">Community Service Projects</strong> — Respond to local practical needs through parish service projects as they arise.</span></li>
                      <li className="flex items-start gap-3 text-slate-700"><Globe className="mt-1 size-5 shrink-0 text-orange-700" aria-hidden /><span><strong className="text-slate-900">Mission Partnerships</strong> — Connect with Mulanje Mission Hospital or other community partners where outreach programmes and opportunities are active.</span></li>
                    </ul>
                  </section>

                  <section className="border-t border-slate-200 pt-8">
                    <h2 className="mb-4 text-xl font-semibold text-slate-900">Who We Are</h2>
                    <p className="mb-5 leading-relaxed text-slate-700">
                      Outreach is served through the diaconate and coordinated practical roles, with accountability through the congregation&apos;s church leadership.
                    </p>
                    <ul className="space-y-3 text-slate-700">
                      <li><strong className="text-slate-900">Led by:</strong> The Lead Deacon / Outreach Coordinator, who coordinates outreach within the diaconate.</li>
                      <li><strong className="text-slate-900">Supported by:</strong> Food Pantry, Community Service, and Mission Partnerships Coordinators, who help organize specific areas of practical service.</li>
                      <li><strong className="text-slate-900">Accountable through:</strong> Elder oversight and Kirk Session, with deacons coordinating practical outreach work.</li>
                      <li><strong className="text-slate-900">Serving together:</strong> Current responsibilities and any term arrangements should be confirmed with the parish minister or Session.</li>
                    </ul>
                  </section>

                  <section className="border-t border-slate-200 pt-8">
                    <h2 className="mb-4 text-xl font-semibold text-slate-900">How to Get Involved</h2>
                    <h3 className="mb-2 text-lg font-semibold text-slate-900">To learn about current outreach needs</h3>
                    <p className="mb-5 leading-relaxed text-slate-700">
                      Speak with the Lead Deacon. Outreach work responds to community needs, so current projects and opportunities are best confirmed with the ministry.
                    </p>
                    <h3 className="mb-2 text-lg font-semibold text-slate-900">To help with the food pantry</h3>
                    <ul className="mb-5 list-disc space-y-2 pl-6 text-slate-700">
                      <li>Willingness to help with donations, storage, or distribution</li>
                      <li>Discretion and compassion when working with households seeking support</li>
                    </ul>
                    <h3 className="mb-2 text-lg font-semibold text-slate-900">To join a community service project</h3>
                    <p className="mb-5 leading-relaxed text-slate-700">
                      No special qualification is needed for many volunteer activities. Ask the Lead Deacon when a project is active and how you can help.
                    </p>
                    <h3 className="mb-2 text-lg font-semibold text-slate-900">To support mission partnerships</h3>
                    <p className="leading-relaxed text-slate-700">
                      If you have experience in health, community development, or related work, speak with the coordinator about current partnership activities and where your skills may be useful.
                    </p>
                  </section>

                  <section className="border-t border-slate-200 pt-8">
                    <h2 className="mb-4 text-xl font-semibold text-slate-900">Growing Beyond Outreach Ministry</h2>
                    <p className="mb-5 leading-relaxed text-slate-700">
                      Outreach offers ways to grow in service and responsibility, with deacons serving in a recognized role within the church&apos;s life and governance.
                    </p>
                    <div className="mb-6 flex flex-wrap items-center justify-center gap-2 rounded-lg bg-orange-50 p-4 text-center text-sm font-semibold text-orange-900">
                      <span>VOLUNTEER IN OUTREACH</span><ArrowRight className="size-4" aria-hidden />
                      <span>COORDINATE A SERVICE AREA</span><ArrowRight className="size-4" aria-hidden />
                      <span>EXPLORE SERVICE IN THE DIACONATE</span><ArrowRight className="size-4" aria-hidden />
                      <span>CONTRIBUTE TO CHURCH LIFE</span>
                    </div>
                    <ul className="mb-6 space-y-3 leading-relaxed text-slate-700">
                      <li><strong className="text-slate-900">Active volunteers</strong> → Consistent care and service help strengthen the parish&apos;s response to local needs.</li>
                      <li><strong className="text-slate-900">Area coordinators</strong> → Organizing food support, community projects, or partnerships builds practical experience in service.</li>
                      <li><strong className="text-slate-900">Considering the diaconate</strong> → Speak with the minister or an elder about discernment, eligibility, and the current process for church office.</li>
                      <li><strong className="text-slate-900">Deacons</strong> → Serve the congregation through the diaconate and may contribute to Session according to local church governance.</li>
                    </ul>
                    <blockquote className="rounded-lg border-l-4 border-orange-500 bg-orange-50 p-5 leading-relaxed text-slate-700">
                      <strong className="text-slate-900">Did you know?</strong> Practical care for neighbours is a visible expression of the church&apos;s service, and many outreach efforts begin with ordinary acts of compassion.
                    </blockquote>
                  </section>
                </div>
              )}
              {roles.length > 0 ? (
                <section className="mt-8">
                  <h2 className="mb-4 text-xl font-semibold text-slate-900">{ministry.name} roles</h2>
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {roles.map((role) => {
                      const directoryLeader = ministrySlug ? findDirectoryLeader(ministrySlug, role, leadershipPagePeople) : undefined;
                      const imageUrl = role.imageUrl || directoryLeader?.imageUrl;
                      return (
                        <article key={role.id ?? role.key} className="overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm">
                          <div className="flex aspect-[4/3] items-center justify-center overflow-hidden bg-orange-50">
                            {imageUrl ? <img src={imageUrl} alt={role.name || role.title} className="h-full w-full object-cover" /> : <UserRound className="size-20 text-orange-300" aria-hidden />}
                          </div>
                          <div className="p-6">
                            <p className="mb-1 text-xs uppercase text-orange-700">Leader</p>
                            <h3 className="mb-2 text-xl font-semibold text-slate-900">{role.name || directoryLeader?.name || "Name to be confirmed"}</h3>
                            <p className="mb-1 text-sm font-medium text-slate-700">{role.title}</p>
                            <p className="mb-3 text-sm font-medium text-orange-700">{role.position || directoryLeader?.position}</p>
                            <p className="text-sm leading-relaxed text-slate-600">{role.bio || directoryLeader?.bio}</p>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              ) : null}
              <p className="mt-5 text-slate-700">{isYouthMinistry || isChildrenMinistry || isWorshipMinistry || isWomenMinistry || isMenMinistry || isOutreachMinistry ? "Speak with an elder or the parish minister to learn how to participate at Mulanje Mission CCAP." : `Speak with an elder or the parish minister to learn how to participate at ${SITE.shortName}.`}</p>
            </div>
            {!isYouthMinistry && !isChildrenMinistry && !isWorshipMinistry && !isWomenMinistry && !isMenMinistry && !isOutreachMinistry ? <div className="rounded-lg border border-orange-200 bg-orange-50 p-6">
              <h2 className="mb-4 text-xl font-semibold text-slate-900">Ways to take part</h2>
              <ul className="space-y-3">
                {ministry.activities.map((activity) => (
                  <li key={activity} className="flex items-start gap-3 text-slate-700">
                    <BookOpen className="mt-0.5 size-5 shrink-0 text-orange-700" aria-hidden />
                    <span>{activity}</span>
                  </li>
                ))}
              </ul>
              {isYouthMinistry ? (
                <p className="mt-5 border-t border-orange-200 pt-4 text-sm leading-relaxed text-slate-600">
                  Each prayer-house youth group sets its own weekly meeting time — contact your group leader or the Steering Committee for details.
                </p>
              ) : (
                <p className="mt-5 border-t border-orange-200 pt-4 text-sm leading-relaxed text-slate-600">
                  Meeting times vary by group. Contact the ministry leader or parish office for current schedules and details.
                </p>
              )}
            </div> : null}
          </div>
        </div>
      </section>
    </div>
  );
}