import { ArrowLeft, ArrowRight, Baby, BookOpen, Globe, Handshake, Heart, Music, UserRound, Users, Hand, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router";
import PageHeader from "../components/PageHeader";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";
import { getDefaultMinistryRoles, type MinistryRole } from "../data/ministryRoles";
import { getMinistryLeadership, LEADERSHIP_ROLES, type LeadershipRole } from "../data/leadership";
import { useSiteSettings } from "../site";
import { apiUrl } from "@/lib/apiBase";

const MINISTRY_DETAILS = {
  youth: {
    name: "Youth",
    icon: Sparkles,
    summary: "Bible study, fellowship, worship and service for young people.",
    details: "Christian Youth Fellowship brings young people from the prayer houses together to grow in faith, serve their communities, and share fellowship.",
    activities: [
      "Join your prayer-house's weekly youth Bible study",
      "Audition for the Youth Choir",
      "Stand for election to the Steering Committee (Chairperson, Vice-Chair, Secretary, or Treasurer) when terms open",
      "Attend Presbytery/Synod youth conferences when announced",
    ],
  },
  children: {
    name: "Children",
    icon: Baby,
    summary: "Sunday school, VBS and worship for children.",
    details: "The Sunday School Superintendent coordinates the programme, while age-group teachers care for children and the children's choir supports worship. Ask the parish about current classes and schedules.",
    activities: ["Ask the Sunday School Superintendent about classes and schedules", "Join an age-group Sunday School class", "Help teach or care for a Sunday School class", "Take part in the children's choir when it is meeting"],
  },
  worship: {
    name: "Worship",
    icon: Music,
    summary: "Choirs, readers and volunteers who lead our worship.",
    details: "The minister and Session guide worship, with music coordination and the main, women's, and youth choirs supporting services. Readers and other volunteers help lead prayer and Scripture.",
    activities: ["Speak with a Choir Master about joining a parish choir", "Ask the Music Coordinator about rehearsals and music support", "Volunteer for Scripture reading, prayer, or hospitality", "Help with worship media or technical support where available"],
  },
  women: {
    name: "Women",
    icon: Hand,
    summary: "Fellowship, prayer and service for the women of our parish.",
    details: "The Chairperson and committee coordinate Chigwirizano cha Amayi, its fellowship, and its service and self-help work. The group is represented to Session through its leadership.",
    activities: ["Ask the Chairperson how to join and when the group meets", "Take part in prayer, Bible study, and fellowship", "Serve through parish care and community projects", "Support self-help and development work when organized"],
  },
  men: {
    name: "Men",
    icon: Handshake,
    summary: "Prayer, Bible study and service for the men of our parish.",
    details: "The Fellowship Chairperson represents the group to Session, while the Prayer and Bible Study Coordinator helps organize discipleship gatherings. Members serve together as needs arise.",
    activities: ["Ask the Fellowship Chairperson how to join and when the group meets", "Take part in prayer and Bible study", "Serve in parish and community projects", "Support fellowship activities through your time and skills"],
  },
  outreach: {
    name: "Outreach",
    icon: Globe,
    summary: "Practical care and community service through the diaconate.",
    details: "Deacons coordinate practical outreach under Session oversight. Contact the Lead Deacon or Outreach Coordinator to learn which local needs and service projects are active.",
    activities: ["Speak with the Lead Deacon about current outreach needs", "Help with visits and practical care for neighbours", "Join parish community service projects when organized", "Ask about current mission and community-health partnerships"],
  },
} as const;

type WorshipLeader = LeadershipRole & { category?: string };
type ManagedMinistry = {
  slug: string;
  name: string;
  icon: string;
  imageUrl: string;
  description: string;
  details: string;
  activities: string;
  showJoinButton: boolean;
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

function formatRoleCardName(name: string): string {
  const withoutHonorific = name.replace(/^(?:Rev(?:erend)?|Dr|Mr|Mrs|Ms|Miss|Prof(?:essor)?)\.?\s+/i, "").trim();
  return withoutHonorific
    .replace(/^Enerst\b/i, "Ernest")
    .replace(/^Peason\b/i, "Pearson");
}

function formatWomenRoleName(name: string): string {
  const bareName = name.replace(/^(?:Mr|Mrs|Ms|Miss)\.?\s+/i, "").trim();
  return bareName ? `Mrs ${bareName}` : "";
}

function formatRoleCardTitle(title: string): string {
  if (!title) return "";
  const sentence = title.toLowerCase().replace(/\bvbs\b/i, "VBS");
  return sentence.replace(/^./, (letter) => letter.toUpperCase());
}

function formatMenRoleName(name: string): string {
  const bareName = name.replace(/^Mr\.?\s+/i, "").trim();
  return bareName ? `Mr ${bareName}` : "";
}

function formatChildrenRoleTitle(key: string): string {
  const titles: Record<string, string> = {
    superintendent: "Sunday school chair",
    "age-teachers": "Class teacher",
    vbs: "VBS coordinator",
    choir: "Children's choir director",
  };
  return titles[key] ?? "";
}

export default function MinistryDetail() {
  const SITE = useSiteSettings();
  const { ministrySlug } = useParams();
  const fallback = ministrySlug ? MINISTRY_DETAILS[ministrySlug as keyof typeof MINISTRY_DETAILS] : undefined;
  const [managed, setManaged] = useState<ManagedMinistry>();
  const [managedLoaded, setManagedLoaded] = useState(false);
  const [leadershipPagePeople, setLeadershipPagePeople] = useState<WorshipLeader[]>(getMinistryLeadership(LEADERSHIP_ROLES));

  useEffect(() => {
    if (!ministrySlug) return;
    setManaged(undefined);
    setManagedLoaded(false);
    fetch(apiUrl("/api/public/ministries"))
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("ministries")))
      .then((data: { items: ManagedMinistry[] }) => {
        const item = data.items.find((value) => value.slug === ministrySlug);
        if (item) setManaged(item);
      })
      .catch(() => undefined)
      .finally(() => setManagedLoaded(true));
  }, [ministrySlug]);

  useEffect(() => {
    if (!ministrySlug || !["worship", "youth", "children", "women", "men", "outreach"].includes(ministrySlug)) return;
    fetch(apiUrl("/api/public/leadership"))
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("leadership")))
      .then((data: { items: WorshipLeader[] }) => setLeadershipPagePeople(getMinistryLeadership(data.items)))
      .catch(() => undefined);
  }, [ministrySlug]);

  if (!fallback && !managed) return managedLoaded ? <Navigate to="/ministries" replace /> : <div className="min-h-40" aria-busy="true" />;

  const isYouthMinistry = ministrySlug === "youth";
  const isChildrenMinistry = ministrySlug === "children";
  const isWorshipMinistry = ministrySlug === "worship";
  const isWomenMinistry = ministrySlug === "women";
  const isMenMinistry = ministrySlug === "men";
  const isOutreachMinistry = ministrySlug === "outreach";
  const hasManagedActivities = Boolean(managed?.activities.trim());
  const useFallbackContent = Boolean(fallback) && (isYouthMinistry || isChildrenMinistry || isWorshipMinistry || isWomenMinistry || isMenMinistry || isOutreachMinistry || !hasManagedActivities);
  const fallbackIcon = fallback?.icon ?? Users;
  const ministry = managed
    ? {
      name: useFallbackContent ? fallback?.name ?? managed.name : managed.name,
      icon: fallbackIcon,
      summary: useFallbackContent ? fallback?.summary ?? managed.description : managed.description,
      details: useFallbackContent ? fallback?.details ?? managed.details : managed.details,
      activities: useFallbackContent ? fallback?.activities ?? [] : managed.activities.split("\n").map((value) => value.trim()).filter(Boolean),
    }
    : fallback!;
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
        imageUrl={managed?.imageUrl || PAGE_HEADER_IMAGES.ministries}
        eyebrow={
          <Link to="/ministries" className="inline-flex items-center gap-2 text-sm text-amber-100 transition-colors hover:text-white">
            <ArrowLeft className="size-4" aria-hidden />
            Back to Ministries
          </Link>
        }
      />
      <section className="bg-white py-16">
        <div className={isStructuredMinistry ? "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" : "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"}>
          {managed?.showJoinButton ? <div className="mb-8 flex justify-end"><Link to={`/join-ministry?team=${encodeURIComponent(managed.slug)}`} className="inline-flex min-h-11 items-center rounded-md bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-700">Join this ministry</Link></div> : null}
          <div className={`grid items-start gap-10 ${isStructuredMinistry ? "grid-cols-1" : "md:grid-cols-[1.2fr_0.8fr]"}`}>
            <div className={isStructuredMinistry ? "w-full" : ""}>
              {isWorshipMinistry ? (
                <div>
                  <section className="relative left-1/2 w-screen -translate-x-1/2 bg-white px-4 py-12 text-center sm:px-6 lg:px-8">
                    <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Our service</p>
                    <h2 className="mb-4 text-2xl font-semibold text-slate-900">Serving through music and prayer</h2>
                    <p className="mx-auto max-w-[750px] leading-relaxed text-slate-700">
                      Worship Ministry brings choirs, Scripture, prayer and technical support together to serve parish worship.
                    </p>
                  </section>

                  <section className="relative left-1/2 w-screen -translate-x-1/2 bg-[#FFF7ED] px-4 py-12 text-center sm:px-6 lg:px-8">
                    <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Participation</p>
                    <h2 className="mb-3 text-2xl font-semibold text-slate-900">How to join</h2>
                    <p className="mx-auto max-w-[750px] leading-relaxed text-slate-700">
                      Speak to a choir master or the music coordinator to ask about rehearsals, Scripture reading or worship support.
                    </p>
                  </section>

                  <section className="relative left-1/2 w-screen -translate-x-1/2 bg-white px-4 py-12 text-center sm:px-6 lg:px-8">
                    <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Leadership</p>
                    <h2 className="mb-3 text-2xl font-semibold text-slate-900">Who leads Worship</h2>
                    <p className="mx-auto mb-8 max-w-[750px] leading-relaxed text-slate-700">
                      The minister and Session provide oversight; choir and music leaders coordinate the work of worship.
                    </p>
                    {orderedRoles.filter((role) => role.published !== false).length > 0 ? (
                      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 justify-center gap-4 sm:grid-cols-2 lg:grid-cols-5">
                        {orderedRoles.filter((role) => role.published !== false).map((role) => (
                          <article key={role.id ?? role.key} className="overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm">
                            <div className="flex h-[140px] items-center justify-center overflow-hidden bg-orange-50">
                              {role.imageUrl ? <img src={role.imageUrl} alt={role.name?.trim() || role.title} className="h-full w-full object-cover object-center" loading="lazy" /> : <UserRound className="size-14 text-orange-300" aria-hidden />}
                            </div>
                            <div className="p-4 text-center">
                              {role.name?.trim() ? <h3 className="mb-1 text-base font-semibold text-slate-900">{role.name.trim()}</h3> : null}
                              <p className="text-sm font-medium text-slate-700">{formatRoleCardTitle(role.title)}</p>
                            </div>
                          </article>
                        ))}
                      </div>
                    ) : null}
                  </section>

                  <section className="relative left-1/2 w-screen -translate-x-1/2 bg-[#FFF7ED] px-4 py-12 text-center sm:px-6 lg:px-8">
                    <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Next steps</p>
                    <h2 className="mb-5 text-2xl font-semibold text-slate-900">A path of service</h2>
                    <ol className="mx-auto grid max-w-5xl gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      {["Join a choir", "Serve in worship", "Lead a choir", "Support music ministry"].map((step, index) => (
                        <li key={step} className="rounded-lg border border-orange-100 bg-white px-4 py-5 text-center text-base font-semibold text-slate-900">
                          <span className="mx-auto mb-2 flex size-7 items-center justify-center rounded-full bg-orange-700 text-sm text-white">{index + 1}</span>
                          {step}
                        </li>
                      ))}
                    </ol>
                  </section>
                </div>
              ) : !isYouthMinistry && !isChildrenMinistry && !isWomenMinistry && !isMenMinistry && !isOutreachMinistry ? (
                <>
                  <Icon className="mb-5 size-14 text-orange-700" aria-hidden />
                  <h2 className="mb-5 text-xl font-semibold text-slate-900">Grow and serve with us</h2>
                  <p className="text-lg leading-relaxed text-slate-700">{ministry.details}</p>
                </>
              ) : isYouthMinistry ? (
                <div className="-mx-4 sm:-mx-6 lg:-mx-8">
                  <section className="bg-white px-4 py-12 text-center sm:px-6 lg:px-8">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-orange-700">CYF</p>
                    <h2 className="mb-4 text-2xl font-semibold text-slate-900">What is CYF?</h2>
                    <p className="mx-auto max-w-[750px] leading-relaxed text-slate-700">
                      Christian Youth Fellowship (CYF) is Mulanje Mission CCAP&apos;s youth network. Teens and young adults meet in prayer-house groups for Bible study, fellowship, worship, service, and leadership.
                    </p>
                  </section>

                  <section className="bg-[#FFF7ED] px-4 py-12 text-center sm:px-6 lg:px-8">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-orange-700">Participation</p>
                    <h2 className="mb-3 text-2xl font-semibold text-slate-900">How to join</h2>
                    <p className="mx-auto max-w-[750px] leading-relaxed text-slate-700">
                      Speak to your prayer-house youth leader or an elder. No qualification is needed; regular attendance and a willingness to serve are enough.
                      <span className="mt-2 block">Groups usually meet weekly; ask your prayer-house leader for the current day and time.</span>
                    </p>
                  </section>

                  <section className="bg-white px-4 py-12 text-center sm:px-6 lg:px-8">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-orange-700">Leadership</p>
                    <h2 className="mb-3 text-2xl font-semibold text-slate-900">Who leads CYF</h2>
                    <p className="mx-auto mb-8 max-w-[750px] leading-relaxed text-slate-700">
                      Each prayer-house group has a leader. The elected Steering Committee coordinates youth activities and represents CYF to Session.
                    </p>
                    {orderedRoles.filter((role) => role.published !== false).length > 0 ? (
                      <div className="grid grid-cols-1 gap-4 text-left sm:grid-cols-2 lg:grid-cols-5">
                        {orderedRoles.filter((role) => role.published !== false).map((role) => {
                          return (
                            <article key={role.id ?? role.key} className="overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm">
                              <div className="flex h-[140px] items-center justify-center overflow-hidden bg-orange-50">
                                {role.imageUrl ? <img src={role.imageUrl} alt={role.name || role.title} className="h-full w-full object-cover object-center" loading="lazy" /> : <UserRound className="size-14 text-orange-300" aria-hidden />}
                              </div>
                              <div className="p-4 text-center">
                                {role.name?.trim() ? <h3 className="mb-1 text-base font-semibold text-slate-900">{role.name.trim()}</h3> : null}
                                <p className="text-sm font-medium text-slate-700">{formatRoleCardTitle(role.title)}</p>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    ) : null}
                  </section>

                  <section className="bg-[#FFF7ED] px-4 py-12 text-center sm:px-6 lg:px-8">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-orange-700">Growing</p>
                    <h2 className="mb-5 text-2xl font-semibold text-slate-900">A path of service</h2>
                    <ol className="grid gap-3 text-left sm:grid-cols-2 lg:grid-cols-4">
                      {["Join CYF", "Serve in a role", "Lead the committee", "Move into adult ministry"].map((step, index) => (
                        <li key={step} className="rounded-lg border border-orange-100 bg-white px-4 py-5 text-center text-base font-semibold text-slate-900">
                          <span className="mb-2 flex size-7 items-center justify-center rounded-full bg-orange-700 text-sm text-white mx-auto">{index + 1}</span>
                          {step}
                        </li>
                      ))}
                    </ol>
                  </section>
                </div>
              ) : isChildrenMinistry ? (
                <div>
                  <section className="bg-white px-4 py-12 text-center sm:px-6 lg:px-8">
                    <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Children</p>
                    <h2 className="mb-4 text-2xl font-semibold text-slate-900">Growing in faith</h2>
                    <p className="mx-auto max-w-[750px] leading-relaxed text-slate-700">
                      Children&apos;s Ministry helps children learn Scripture, pray, worship and belong through Sunday School, the children&apos;s choir and age-group activities.
                    </p>
                  </section>

                  <section className="bg-[#FFF7ED] px-4 py-12 text-center sm:px-6 lg:px-8">
                    <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Participation</p>
                    <h2 className="mb-3 text-2xl font-semibold text-slate-900">How to join</h2>
                    <p className="mx-auto max-w-[750px] leading-relaxed text-slate-700">
                      Bring children to Sunday School or ask the parish office about the current class schedule and age groups. Parents and volunteers are welcome to help.
                    </p>
                  </section>

                  <section className="bg-white px-4 py-12 text-center sm:px-6 lg:px-8">
                    <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Leadership</p>
                    <h2 className="mb-3 text-2xl font-semibold text-slate-900">Who leads Children&apos;s Ministry</h2>
                    <p className="mx-auto mb-8 max-w-[750px] leading-relaxed text-slate-700">
                      The Sunday School Superintendent coordinates the programme, supported by age-group teachers and the choir director.
                    </p>
                    {orderedRoles.filter((role) => role.published !== false).length > 0 ? (
                      <div className="mx-auto grid w-full max-w-5xl grid-cols-1 justify-center gap-4 text-left sm:grid-cols-2 lg:grid-cols-4">
                        {orderedRoles.filter((role) => role.published !== false).map((role) => (
                          <article key={role.id ?? role.key} className="overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm">
                            <div className="flex h-[140px] items-center justify-center overflow-hidden bg-orange-50">
                              {role.imageUrl ? <img src={role.imageUrl} alt={role.name || role.title} className="h-full w-full object-cover object-center" loading="lazy" /> : <UserRound className="size-14 text-orange-300" aria-hidden />}
                            </div>
                            <div className="p-4 text-center">
                              {role.name ? <h3 className="mb-1 text-base font-semibold text-slate-900">{role.name.trim()}</h3> : null}
                              <p className="text-sm font-medium text-slate-700">{formatChildrenRoleTitle(role.key)}</p>
                            </div>
                          </article>
                        ))}
                      </div>
                    ) : null}
                  </section>

                  <section className="bg-[#FFF7ED] px-4 py-12 text-center sm:px-6 lg:px-8">
                    <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Next steps</p>
                    <h2 className="mb-5 text-2xl font-semibold text-slate-900">A path of service</h2>
                    <ol className="mx-auto grid max-w-5xl gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      {["Join Sunday School", "Serve in a class", "Join the choir", "Move into youth ministry"].map((step, index) => (
                        <li key={step} className="rounded-lg border border-orange-100 bg-white px-4 py-5 text-center text-base font-semibold text-slate-900">
                          <span className="mx-auto mb-2 flex size-7 items-center justify-center rounded-full bg-orange-700 text-sm text-white">{index + 1}</span>
                          {step}
                        </li>
                      ))}
                    </ol>
                  </section>
                </div>
              ) : isWomenMinistry ? (
                <div>
                  <section className="relative left-1/2 w-screen -translate-x-1/2 bg-white px-4 py-12 text-center sm:px-6 lg:px-8">
                    <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Our fellowship</p>
                    <h2 className="mb-4 text-2xl font-semibold text-slate-900">Growing in faith and service</h2>
                    <p className="mx-auto max-w-[750px] leading-relaxed text-slate-700">
                      Chigwirizano cha Amayi brings women together for fellowship, prayer, mutual support and service.
                    </p>
                  </section>

                  <section className="relative left-1/2 w-screen -translate-x-1/2 bg-[#FFF7ED] px-4 py-12 text-center sm:px-6 lg:px-8">
                    <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Participation</p>
                    <h2 className="mb-3 text-2xl font-semibold text-slate-900">How to join</h2>
                    <p className="mx-auto max-w-[750px] leading-relaxed text-slate-700">
                      Speak with the Chairperson or parish office to ask about meeting times and taking part.
                    </p>
                  </section>

                  <section className="relative left-1/2 w-screen -translate-x-1/2 bg-white px-4 py-12 text-center sm:px-6 lg:px-8">
                    <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Leadership</p>
                    <h2 className="mb-3 text-2xl font-semibold text-slate-900">Who leads the women's fellowship</h2>
                    <p className="mx-auto mb-8 max-w-[750px] leading-relaxed text-slate-700">
                      An elected executive committee leads Chigwirizano cha Amayi, with other members serving on the committee. Contact the parish office to reach the Chairperson.
                    </p>
                    {orderedRoles.filter((role) => role.published !== false).length > 0 ? (
                      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 justify-center gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {orderedRoles
                          .filter((role) => role.published !== false)
                          .map((role) => (
                            <article key={role.id ?? role.key} className="overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm">
                              <div className="flex h-[140px] items-center justify-center overflow-hidden bg-orange-50">
                                {role.imageUrl ? <img src={role.imageUrl} alt={role.name?.trim() || role.title} className="h-full w-full object-cover object-center" loading="lazy" /> : <UserRound className="size-14 text-orange-300" aria-hidden />}
                              </div>
                              <div className="p-4 text-center">
                                {role.name?.trim() ? (
                                  <>
                                    <h3 className="mb-1 text-base font-semibold text-slate-900">{role.name.trim()}</h3>
                                    <p className="text-sm font-medium text-slate-700">{formatRoleCardTitle(role.title)}</p>
                                  </>
                                ) : (
                                  <h3 className="text-sm font-medium text-slate-700">{formatRoleCardTitle(role.title)}</h3>
                                )}
                              </div>
                            </article>
                          ))}
                      </div>
                    ) : null}
                  </section>

                  <section className="relative left-1/2 w-screen -translate-x-1/2 bg-[#FFF7ED] px-4 py-12 text-center sm:px-6 lg:px-8">
                    <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Next steps</p>
                    <h2 className="mb-5 text-2xl font-semibold text-slate-900">A path of service</h2>
                    <ol className="mx-auto grid max-w-5xl gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      {["Join the fellowship", "Serve in an activity", "Join the committee", "Support wider service"].map((step, index) => (
                        <li key={step} className="rounded-lg border border-orange-100 bg-white px-4 py-5 text-center text-base font-semibold text-slate-900">
                          <span className="mx-auto mb-2 flex size-7 items-center justify-center rounded-full bg-orange-700 text-sm text-white">{index + 1}</span>
                          {step}
                        </li>
                      ))}
                    </ol>
                  </section>
                </div>
              ) : isMenMinistry ? (
                <div>
                  <section className="relative left-1/2 w-screen -translate-x-1/2 bg-white px-4 py-12 text-center sm:px-6 lg:px-8">
                    <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Our fellowship</p>
                    <h2 className="mb-4 text-2xl font-semibold text-slate-900">Growing in faith and service</h2>
                    <p className="mx-auto max-w-[750px] leading-relaxed text-slate-700">
                      Men's Fellowship brings men together for prayer, Bible study, fellowship and service.
                    </p>
                  </section>

                  <section className="relative left-1/2 w-screen -translate-x-1/2 bg-[#FFF7ED] px-4 py-12 text-center sm:px-6 lg:px-8">
                    <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Participation</p>
                    <h2 className="mb-3 text-2xl font-semibold text-slate-900">How to join</h2>
                    <p className="mx-auto max-w-[750px] leading-relaxed text-slate-700">
                      Speak with the Fellowship Chairperson or parish office to ask about meeting times and upcoming gatherings.
                    </p>
                  </section>

                  <section className="relative left-1/2 w-screen -translate-x-1/2 bg-white px-4 py-12 text-center sm:px-6 lg:px-8">
                    <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Leadership</p>
                    <h2 className="mb-3 text-2xl font-semibold text-slate-900">Who leads men's fellowship</h2>
                    <p className="mx-auto mb-8 max-w-[750px] leading-relaxed text-slate-700">
                      The Fellowship Chairperson leads the group, with support from the Secretary, Treasurer and Prayer and Bible Study Coordinator.
                    </p>
                    {orderedRoles.filter((role) => role.published !== false).length > 0 ? (
                      <div className="mx-auto grid w-full max-w-5xl grid-cols-1 justify-center gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {orderedRoles.filter((role) => role.published !== false).map((role) => (
                          <article key={role.id ?? role.key} className="overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm">
                            <div className="flex h-[140px] items-center justify-center overflow-hidden bg-orange-50">
                              {role.imageUrl ? <img src={role.imageUrl} alt={role.name || role.title} className="h-full w-full object-cover object-center" loading="lazy" /> : <UserRound className="size-14 text-orange-300" aria-hidden />}
                            </div>
                            <div className="p-4 text-center">
                              {role.name?.trim() ? <h3 className="mb-1 text-base font-semibold text-slate-900">{formatMenRoleName(role.name)}</h3> : null}
                              <p className="text-sm font-medium text-slate-700">{role.key === "chair" ? "Chairperson" : role.key === "prayer" ? "Prayer and Bible study coordinator" : formatRoleCardTitle(role.title)}</p>
                            </div>
                          </article>
                        ))}
                      </div>
                    ) : null}
                  </section>

                  <section className="relative left-1/2 w-screen -translate-x-1/2 bg-[#FFF7ED] px-4 py-12 text-center sm:px-6 lg:px-8">
                    <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Next steps</p>
                    <h2 className="mb-5 text-2xl font-semibold text-slate-900">A path of service</h2>
                    <ol className="mx-auto grid max-w-5xl gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      {["Join the fellowship", "Take part in prayer", "Serve the parish", "Support wider church life"].map((step, index) => (
                        <li key={step} className="rounded-lg border border-orange-100 bg-white px-4 py-5 text-center text-base font-semibold text-slate-900">
                          <span className="mx-auto mb-2 flex size-7 items-center justify-center rounded-full bg-orange-700 text-sm text-white">{index + 1}</span>
                          {step}
                        </li>
                      ))}
                    </ol>
                  </section>
                </div>
              ) : (
                <div>
                  <section className="relative left-1/2 w-screen -translate-x-1/2 bg-white px-4 py-12 text-center sm:px-6 lg:px-8">
                    <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Our service</p>
                    <h2 className="mb-4 text-2xl font-semibold text-slate-900">Serving neighbours in practical ways</h2>
                    <p className="mx-auto max-w-[750px] leading-relaxed text-slate-700">
                      Outreach Ministry puts the parish's care into action through practical support and community service.
                    </p>
                  </section>

                  <section className="relative left-1/2 w-screen -translate-x-1/2 bg-[#FFF7ED] px-4 py-12 text-center sm:px-6 lg:px-8">
                    <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Participation</p>
                    <h2 className="mb-3 text-2xl font-semibold text-slate-900">How to join</h2>
                    <p className="mx-auto max-w-[750px] leading-relaxed text-slate-700">
                      Speak with the Lead Deacon or parish office to ask about current outreach needs and volunteer opportunities.
                    </p>
                  </section>

                  <section className="relative left-1/2 w-screen -translate-x-1/2 bg-white px-4 py-12 text-center sm:px-6 lg:px-8">
                    <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Leadership</p>
                    <h2 className="mb-3 text-2xl font-semibold text-slate-900">Who leads Outreach</h2>
                    <p className="mx-auto mb-8 max-w-[750px] leading-relaxed text-slate-700">
                      Led by the Lead Deacon and supported by the named outreach coordinators. Contact the parish office to reach the outreach team.
                    </p>
                    {orderedRoles.filter((role) => role.published !== false).length > 0 ? (
                      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 justify-center gap-4 sm:grid-cols-2 lg:grid-cols-5">
                        {orderedRoles.filter((role) => role.published !== false).map((role) => (
                          <article key={role.id ?? role.key} className="overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm">
                            <div className="flex h-[140px] items-center justify-center overflow-hidden bg-orange-50">
                              {role.imageUrl ? <img src={role.imageUrl} alt={role.name || role.title} className="h-full w-full object-cover object-center" loading="lazy" /> : <UserRound className="size-14 text-orange-300" aria-hidden />}
                            </div>
                            <div className="p-4 text-center">
                              {role.name?.trim() ? <h3 className="mb-1 text-base font-semibold text-slate-900">{role.name.trim()}</h3> : null}
                              <p className="text-sm font-medium text-slate-700">{formatRoleCardTitle(role.title)}</p>
                            </div>
                          </article>
                        ))}
                      </div>
                    ) : null}
                  </section>

                  <section className="relative left-1/2 w-screen -translate-x-1/2 bg-[#FFF7ED] px-4 py-12 text-center sm:px-6 lg:px-8">
                    <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Next steps</p>
                    <h2 className="mb-5 text-2xl font-semibold text-slate-900">A path of service</h2>
                    <ol className="mx-auto grid max-w-5xl gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      {["Volunteer in outreach", "Join a service project", "Support a partnership", "Serve through the diaconate"].map((step, index) => (
                        <li key={step} className="rounded-lg border border-orange-100 bg-white px-4 py-5 text-center text-base font-semibold text-slate-900">
                          <span className="mx-auto mb-2 flex size-7 items-center justify-center rounded-full bg-orange-700 text-sm text-white">{index + 1}</span>
                          {step}
                        </li>
                      ))}
                    </ol>
                  </section>
                </div>
              )}
              {roles.length > 0 && !isYouthMinistry && !isChildrenMinistry && !isWorshipMinistry && !isWomenMinistry && !isMenMinistry && !isOutreachMinistry ? (
                <section className="mt-8">
                  <h2 className="mb-4 text-xl font-semibold text-slate-900">{ministry.name} roles</h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                    {roles.map((role) => {
                      const directoryLeader = ministrySlug ? findDirectoryLeader(ministrySlug, role, leadershipPagePeople) : undefined;
                      const imageUrl = role.key === "prayer-house" ? "" : (role.imageUrl || directoryLeader?.imageUrl);
                      return (
                        <article key={role.id ?? role.key} className="overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm">
                          <div className="flex h-[140px] items-center justify-center overflow-hidden bg-orange-50">
                            {imageUrl ? <img src={imageUrl} alt={role.name || role.title} className="h-full w-full object-cover object-[center_20%]" loading="lazy" /> : <UserRound className="size-14 text-orange-300" aria-hidden />}
                          </div>
                          <div className="p-4 text-center">
                            {role.name || directoryLeader?.name ? <h3 className="mb-1 text-base font-semibold text-slate-900">{(role.name || directoryLeader?.name || "").trim()}</h3> : null}
                            <p className="text-sm font-medium text-slate-700">{formatRoleCardTitle(role.title)}</p>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              ) : null}
              <div className="mt-8 flex justify-center">
                <Link to="/contact" className="inline-flex min-h-11 items-center justify-center rounded-md bg-orange-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-orange-800">
                  Contact the parish office
                </Link>
              </div>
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