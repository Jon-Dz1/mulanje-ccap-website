import { ArrowLeft, UserRound } from "lucide-react";
import { Link, Navigate, useParams } from "react-router";
import { useEffect, useState } from "react";
import { apiUrl, mediaUrl } from "@/lib/apiBase";
import { SITE } from "../site";
import PageHeader from "../components/PageHeader";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";
import { formatLeaderName } from "../data/leadership";
import { institutionCategoryLabel, institutionImageUrl } from "../lib/institutionCategories";
import { safeArticleHtml } from "../lib/safeArticleHtml";

type InstitutionLeadership = { id: string; name: string; title: string; position: string; contactEmail: string; contactPhone: string; imageUrl: string; showContactDetails: boolean; published: boolean; sortOrder: number };
type Institution = { slug: string; name: string; category: string; description: string; details: string; imageUrl: string; location: string; visitingHours: string; websiteUrl: string; officeEmail: string; officePhone: string; leadership: InstitutionLeadership[] };

function LeadershipPortrait({ person }: { person: InstitutionLeadership }) {
  const [imageFailed, setImageFailed] = useState(false);
  const unavailableRecordedPortrait =
    person.name.includes("Richard Nyirenda") &&
    person.imageUrl.endsWith("388391741a.webp");
  return <div className="h-[220px] bg-orange-50 overflow-hidden flex items-center justify-center">
    {person.imageUrl && !imageFailed && !unavailableRecordedPortrait
      ? <img src={mediaUrl(person.imageUrl)} alt={person.name || person.title} className="h-full w-full object-cover object-[center_20%]" loading="lazy" onError={() => setImageFailed(true)} />
      : <UserRound className="size-16 text-orange-300" aria-hidden />}
  </div>;
}

function institutionLeaderName(person: InstitutionLeadership) {
  const formatted = formatLeaderName(person.name, person.title, person.position);
  if (/^Annie Bwanaisa$/i.test(person.name.trim())) return "Ms Annie Bwanaisa";
  if (/^Susan Kaunda$/i.test(person.name.trim())) return "Mrs Susan Kaunda";
  if (/^Jeremiah Milanzi$/i.test(person.name.trim())) return "Mr Jeremiah Milanzi";
  if (/^Gilbert Zidana$/i.test(person.name.trim())) return "Mr Gilbert Zidana";
  if (/^Victor Matunda$/i.test(person.name.trim())) return "Mr Victor Matunda";
  if (/^Phyoka Mhango$/i.test(person.name.trim())) return "Mr Phyoka Mhango";
  return formatted;
}

function institutionLeaderTitle(person: InstitutionLeadership) {
  if (/Sciences Head of Department/i.test(person.title)) return "Head of Sciences";
  if (/Languages Head of Department/i.test(person.title)) return "Head of Languages";
  if (/Humanities Head of Department/i.test(person.title)) return "Head of Humanities";
  return person.title;
}

type InstitutionContent = {
  displayName: string;
  subtitle: string;
  overview: string;
  goals: string[];
  mission?: string;
  values?: string[];
  vision: string;
  standards?: string[];
  services?: string[];
  credentials?: Array<{ label: string; value: string }>;
  programs: string[];
  entryRequirements?: string[];
  application: string[];
  contacts: Array<{ label: string; value: string; href?: string }>;
  imageUrl?: string;
  logoUrl?: string;
};

const MMH_LOGO_URL = "/mulanje-mission-hospital-logo.jpg";

const INSTITUTION_CONTENT: Record<string, InstitutionContent> = {
  "mulanje-mission-hospital": {
    displayName: "Mulanje Mission Hospital",
    subtitle: "Compassionate care, community health, and practical support.",
    imageUrl: PAGE_HEADER_IMAGES.hospital,
    logoUrl: MMH_LOGO_URL,
    overview: "Serving the community since the late 1800s, Mulanje Mission Hospital has operated continuously on its current site since 1928. It provides clinical care, maternity and inpatient services, outreach, and health education in line with the mission of Mulanje Mission CCAP.",
    goals: [
      "Provide accessible, affordable, and compassionate patient care.",
      "Strengthen maternal, child, and community health services.",
      "Support professional practice and local health service improvement.",
      "Deliver Christ-centered service that responds to human need with dignity and respect.",
    ],
    vision: "To be a trusted centre of healing, service, and community health transformation in Mulanje and beyond.",
    credentials: [
      { label: "Founded", value: "Serving the community since the late 1800s, and on its current site since 1928." },
      { label: "Beds", value: "220 beds" },
      { label: "Catchment", value: "72 villages; approximately 80,000-100,000 people in the immediate local catchment" },
      { label: "Governance", value: "Operates under the Health Board of CCAP Blantyre Synod, with independent audit by Graham Carr Ltd, Blantyre." },
    ],
    standards: [
      "Compassionate patient-centered care",
      "Respect for confidentiality, dignity, and cultural sensitivity",
      "Safe clinical practice and professional accountability",
      "Timely referral and community-focused health support",
    ],
    services: [
      "Maternity, labour and postnatal care",
      "Paediatric care",
      "Surgical and general medical services",
      "Outpatient care",
      "HIV/AIDS and TB care",
      "Maternal and child health",
    ],
    programs: [
      "Outpatient and inpatient care",
      "Maternal and child health support",
      "Community health outreach and health education",
      "Diagnostic and support services",
    ],
    application: [
      "Contact the hospital administration for current service details and patient support information.",
      "Ask for guidance on appointments, referrals, or community outreach services.",
      "Visit the hospital office or call for directions and assistance with your specific care needs.",
    ],
    contacts: [
      { label: "Location", value: SITE.addressLines.join(", ") },
      { label: "Hospital phone", value: "+265 8870 00703", href: "tel:+265887000703" },
      { label: "Hospital email", value: "info@mmh.mw", href: "mailto:info@mmh.mw" },
      { label: "Director email", value: "director@mmh.mw", href: "mailto:director@mmh.mw" },
    ],
  },
  "mulanje-mission-nursing-college": {
    displayName: "Mulanje Mission College of Nursing",
    subtitle: "Training nurses and health workers for compassionate, mission-rooted service.",
    imageUrl: PAGE_HEADER_IMAGES.nursingCollege,
    logoUrl: MMH_LOGO_URL,
    overview: "Located in Mulanje, Malawi, Mulanje Mission College of Nursing trains nursing and midwifery professionals and offers programmes in Public Health and Nutrition and Food Science.",
    goals: [
      "Train competent, ethical, and compassionate nursing professionals.",
      "Build strong clinical and community health skills.",
      "Support the mission of service through quality Christian care.",
    ],
    mission: "The college trains effective healthcare providers in line with regulatory standards, within a supportive learning environment open to all applicants regardless of gender, religion, ethnicity, or social background.",
    values: [
      "Student-centred learning",
      "Excellence and professional competence",
      "Transparency and accountability",
    ],
    vision: "To be a leading institution producing highly qualified healthcare providers who strengthen services and improve the health of Malawians through effective training.",
    credentials: [
      { label: "Accreditation", value: "Accredited by the Nurses and Midwives Council of Malawi." },
      { label: "Governance", value: "Operates under CHAM (Christian Health Association of Malawi), which governs mission-run health training colleges in Malawi." },
    ],
    programs: [
      "Diploma in Nursing and Midwifery — Duration: 3 years",
      "Diploma in Public Health — Duration: contact admissions",
      "Diploma in Nutrition and Food Science — Duration: contact admissions",
    ],
    entryRequirements: [
      "Age: 16-45 years for Nurse Midwife Technician, Public Health, and Nutrition and Food Science applicants.",
      "Nurse Midwife Technician: full MSCE with 4 credits, including English, Biology, and Physics, Chemistry, or Physical Science, plus one of Mathematics, Agriculture, Geography, or Home Economics.",
      "Public Health and Nutrition and Food Science: applicants must have passed the MSCE.",
      "The college admits applicants of any gender, religion, or social background.",
    ],
    application: [
      "Request the current application form and intake dates from the college office.",
      "Submit the completed application form and required supporting documents by the stated deadline.",
      "Follow the college's instructions for selection, fees, and programme start dates.",
    ],
    contacts: [
      { label: "Location", value: SITE.addressLines.join(", ") },
      { label: "College office", value: "+265 (0) 998 830 060", href: "tel:+265998830060" },
      { label: "College email", value: "mjnursing@gmail.com", href: "mailto:mjnursing@gmail.com" },
    ],
  },
  "mulanje-mission-secondary-school": {
    displayName: "Mulanje Mission Community Day Secondary School",
    subtitle: "",
    imageUrl: PAGE_HEADER_IMAGES.secondarySchool,
    overview: "Mulanje Mission Community Day Secondary School is a coeducational Community Day Secondary School in Mulanje, Malawi, established in 1990. It provides secondary education from Form One to Form Four in classrooms supported by a library, computer laboratory, and science laboratory.",
    goals: [
      "Provide quality secondary education from Form One to Form Four.",
      "Develop confident learners who are prepared for further study and responsible citizenship.",
      "Support academic excellence through strong teaching in science, languages, and humanities.",
      "Nurture discipline, leadership, and service within the wider community.",
    ],
    vision: "To equip learners to excel academically and serve their communities with integrity.",
    credentials: [
      { label: "Type", value: "Coeducational Community Day Secondary School" },
      { label: "Established", value: "1990" },
      { label: "Forms offered", value: "Form One to Form Four" },
      { label: "Facilities", value: "Classrooms, library, computer laboratory, science laboratory" },
      { label: "Catchment", value: "Serves more than twelve surrounding villages" },
      { label: "Capacity", value: "450 students" },
      { label: "Staff", value: "18 teachers" },
    ],
    programs: [
      "Form One to Form Four secondary education",
      "Science, languages, and humanities learning",
      "Academic support and school-based leadership",
      "Co-curricular and community service development",
    ],
    application: [
      "Contact the school for information on the current school year, admissions, and registration process.",
      "Submit the required academic records and relevant supporting documents.",
      "Follow the school administration instructions for admission confirmation and enrolment.",
    ],
    contacts: [
      { label: "Location", value: "Mulanje, Malawi" },
      { label: "Catchment", value: "More than twelve surrounding villages" },
      { label: "Capacity", value: "450 students" },
      { label: "Teaching staff", value: "18 teachers" },
    ],
  },
  "mulanje-mission-primary-school": {
    displayName: "Mulanje Mission Primary School",
    subtitle: "",
    imageUrl: PAGE_HEADER_IMAGES.primarySchool,
    overview: "Mulanje Mission Primary School is a mission-run primary school serving more than 4,000 children from the surrounding community with free primary education in line with national policy.",
    goals: [
      "Provide free, accessible primary education.",
      "Build classrooms and teaching resources through partnerships.",
      "Nurture literacy, numeracy, and Christian values.",
    ],
    vision: "To give every child a strong foundation for learning and future growth.",
    credentials: [
      { label: "Type", value: "Primary school, part of the Mulanje Mission institutions" },
      { label: "Enrollment", value: "Over 4,000 pupils" },
      { label: "Fees", value: "Free, in line with national policy" },
      { label: "Facilities", value: "Classrooms supported by partner-church renovation projects" },
      { label: "Partnership", value: "Welcomes support for classrooms and teaching resources" },
    ],
    programs: [
      "Foundation learning and basic literacy",
      "Numeracy and early academic development",
      "Christian values and community formation",
      "School improvement and partner-supported classroom projects",
    ],
    application: [
      "Contact the school office for current enrollment information and admission arrangements.",
      "Submit the required student records and relevant school documents.",
      "Follow the administration's instructions for registration and school placement.",
    ],
    contacts: [
      { label: "Location", value: SITE.addressLines.join(", ") },
    ],
  },
};

export default function InstitutionDetail() {
  const { institutionSlug } = useParams();
  const [item, setItem] = useState<Institution | null>(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    if (!institutionSlug) return;
    fetch(apiUrl(`/api/public/institutions/${institutionSlug}`))
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("institution")))
      .then((data: Institution) => setItem(data))
      .catch(() => setMissing(true));
  }, [institutionSlug]);
  if (missing) return <Navigate to="/institutions" replace />;
  if (!item) return <div className="min-h-[40vh] flex items-center justify-center text-slate-600">Loading institution...</div>;
  const category = institutionCategoryLabel(item.category, institutionSlug);
  const isNursingCollege = institutionSlug === "mulanje-mission-nursing-college";
  const leadership = (item.leadership ?? []).filter((person) => {
    if (!isNursingCollege) return true;
    return Boolean(person.title?.trim());
  });
  const content = institutionSlug ? INSTITUTION_CONTENT[institutionSlug] : undefined;
  const details = isNursingCollege
    ? content?.overview || item.details
    : institutionSlug === "mulanje-mission-hospital"
    ? content?.overview || item.details
    : institutionSlug === "mulanje-mission-secondary-school"
    ? content?.overview || item.details
    : institutionSlug === "mulanje-mission-primary-school"
    ? content?.overview || item.details
    : item.details || content?.overview || "";
  const detailsHtml = safeArticleHtml(details);
  const pageImageUrl = content?.imageUrl || institutionImageUrl(item.imageUrl, item.slug) || PAGE_HEADER_IMAGES.about;
  const pageTitle = content?.displayName ?? item.name;
  const pageSubtitle = content?.subtitle ?? item.description;
  const isHospital = institutionSlug === "mulanje-mission-hospital";
  const standardsHeading = institutionSlug === "mulanje-mission-hospital" ? "Our values" : "Standards they provide";
  const goalsVisionSection = content ? <section className={institutionSlug === "mulanje-mission-primary-school" ? "bg-[#FFF7ED] py-16" : "bg-white py-16"}>
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {institutionSlug === "mulanje-mission-secondary-school" || institutionSlug === "mulanje-mission-primary-school" ? (
        <>
          <div className="mb-8 text-center">
            <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">PURPOSE AND DIRECTION</p>
            <h2 className="text-3xl font-semibold text-slate-900">Our goals and vision</h2>
          </div>
          <div className="mb-8 rounded-2xl border border-orange-100 bg-white px-6 py-5 text-center">
            <h3 className="text-xl font-semibold text-slate-900">Vision</h3>
            <p className="mt-2 text-slate-700 leading-relaxed">{content.vision}</p>
          </div>
        </>
      ) : null}
      <div className={institutionSlug === "mulanje-mission-secondary-school" || institutionSlug === "mulanje-mission-primary-school" ? "grid" : "grid gap-8 lg:grid-cols-2"}>
        <div className={`rounded-2xl border border-orange-100 p-6 ${institutionSlug === "mulanje-mission-primary-school" ? "bg-orange-50" : "bg-white"}`}>
          {institutionSlug === "mulanje-mission-secondary-school" || institutionSlug === "mulanje-mission-primary-school" ? (
            <div className="mb-5 text-center">
              <h3 className="text-2xl font-semibold text-slate-900">Our goals</h3>
            </div>
          ) : <h3 className="text-xl font-semibold text-slate-900 mb-4">{content.mission ? "Mission & values" : "Our goals"}</h3>}
          {content.mission ? <>
            <p className="text-slate-700 leading-relaxed">{content.mission}</p>
            <h4 className="mt-5 mb-3 font-semibold text-slate-900">Core values</h4>
            <ul className="space-y-3 text-slate-700">
              {(content.values ?? []).map((value) => <li key={value} className="flex gap-3"><span className="mt-1 size-2 shrink-0 rounded-full bg-orange-500" aria-hidden /><span>{value}</span></li>)}
            </ul>
          </> : <ul className="space-y-3 text-slate-700">
            {content.goals.map((goal) => <li key={goal} className="flex gap-3"><span className="mt-1 size-2 shrink-0 rounded-full bg-orange-500" aria-hidden /><span>{goal}</span></li>)}
          </ul>}
        </div>
        {institutionSlug !== "mulanje-mission-secondary-school" && institutionSlug !== "mulanje-mission-primary-school" ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h3 className="text-xl font-semibold text-slate-900 mb-4">Vision</h3>
            <p className="text-slate-700 leading-relaxed">{content.vision}</p>
          </div>
        ) : null}
      </div>
    </div>
  </section> : null;
  const institutionDetailsCard = <div className="rounded-xl border border-orange-200 bg-orange-50 p-6">
    {isHospital ? (
      <a
        href="tel:+265887000703"
        className="mb-4 block rounded-lg bg-orange-700 px-4 py-3 text-center font-bold text-white"
      >
        Emergency: +265 8870 00703
      </a>
    ) : null}
    {institutionSlug !== "mulanje-mission-secondary-school" && (item.location || item.visitingHours || item.websiteUrl) ? <div className="space-y-3">
      {item.location ? <p className="text-sm text-slate-700"><span className="font-semibold text-slate-900">Location:</span> {item.location}</p> : null}
      {item.visitingHours ? <p className="text-sm text-slate-700"><span className="font-semibold text-slate-900">{category.toLowerCase() === "hospital" || category.toLowerCase() === "clinic" ? "Visiting hours" : "Opening hours"}:</span> {item.visitingHours}</p> : null}
      {item.websiteUrl ? <a className="block break-all text-sm text-orange-800 hover:underline" href={item.websiteUrl} target="_blank" rel="noreferrer">Website or Facebook page</a> : null}
    </div> : null}
    {institutionSlug !== "mulanje-mission-secondary-school" && (content?.contacts ?? []).length > 0 ? (
      <div className={institutionSlug === "mulanje-mission-secondary-school" ? "flex h-full flex-col" : undefined}>
        {content?.contacts.map((contact) => contact.href
          ? <a key={contact.label} className="mt-2 block text-sm text-orange-800 hover:underline" href={contact.href}>{contact.label}: {contact.value}</a>
          : <p key={contact.label} className="mt-2 text-sm text-slate-700"><span className="font-semibold text-slate-900">{contact.label}:</span> {contact.value}</p>)}
        {!isHospital && institutionSlug !== "mulanje-mission-primary-school" && (item.officeEmail || item.officePhone) ? (
          <div className="mt-3 border-t border-orange-100 pt-3">
            {item.officeEmail ? <a className="mt-2 block break-all text-sm text-orange-800 hover:underline" href={`mailto:${item.officeEmail}`}>{item.officeEmail}</a> : null}
            {item.officePhone ? <a className="mt-1 block text-sm text-orange-800 hover:underline" href={`tel:${item.officePhone}`}>{item.officePhone}</a> : null}
          </div>
        ) : null}
      </div>
    ) : (item.officeEmail || item.officePhone ? <div className="mt-5 border-t border-orange-200 pt-4"><h3 className="font-semibold text-slate-900">Office contact</h3>{item.officeEmail ? <a className="mt-2 block break-all text-sm text-orange-800 hover:underline" href={`mailto:${item.officeEmail}`}>{item.officeEmail}</a> : null}{item.officePhone ? <a className="mt-1 block text-sm text-orange-800 hover:underline" href={`tel:${item.officePhone}`}>{item.officePhone}</a> : null}</div> : null)}
  </div>;

  return <div>
    <PageHeader
      title={pageTitle}
      subtitle={pageSubtitle}
      imageUrl={pageImageUrl}
      eyebrow={<Link to="/institutions" className="inline-flex items-center gap-2 text-sm text-amber-100 transition-colors hover:text-white"><ArrowLeft className="size-4" aria-hidden />Back to Institutions</Link>}
      className="text-center [&_h1]:mx-auto [&_p]:mx-auto"
      overlayClassName={isNursingCollege ? "bg-slate-950/80" : undefined}
    />
    <section className="bg-white py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.2fr_0.8fr] items-stretch">
          <div className={institutionSlug === "mulanje-mission-primary-school" ? "flex flex-col" : ""}>
            <p className="mb-2 text-base font-bold uppercase tracking-[0.14em] text-orange-800">{isNursingCollege ? "Nursing and midwifery" : institutionSlug === "mulanje-mission-secondary-school" ? "Secondary education" : institutionSlug === "mulanje-mission-primary-school" ? "Primary education" : "About the institution"}</p>
            <h2 className="text-3xl text-slate-900 mb-5">{isNursingCollege ? "Training nurses for Malawi" : institutionSlug === "mulanje-mission-secondary-school" ? "Learning that serves the community" : institutionSlug === "mulanje-mission-primary-school" ? "A strong start for every child" : "Care rooted in the community"}</h2>
            <div
              className="text-lg leading-relaxed text-slate-700 [&_a]:text-orange-800 [&_h2]:mb-3 [&_h2]:mt-6 [&_h2]:text-2xl [&_h2]:font-semibold [&_h3]:mb-2 [&_h3]:mt-4 [&_h3]:text-xl [&_h3]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_ol_li]:list-decimal [&_ol]:my-3 [&_ol]:pl-5 [&_p]:mb-4 [&_ul]:my-3 [&_ul]:pl-5"
              dangerouslySetInnerHTML={{ __html: detailsHtml }}
            />
            {institutionSlug === "mulanje-mission-hospital" ? (
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ["Founded", "Since the late 1800s"],
                  ["Beds", "220 beds"],
                  ["Catchment", "72 villages"],
                  ["People", "80,000–100,000"],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg border border-orange-100 bg-orange-50 px-3 py-4 text-center">
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-orange-800">{label}</p>
                    <p className="mt-1 text-sm font-semibold leading-snug text-slate-900">{value}</p>
                  </div>
                ))}
              </div>
            ) : null}
            {isNursingCollege ? (
              <>
                <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    ["Location", "Mulanje, Malawi"],
                    ["Programmes", "Nursing, Public Health, Nutrition and Food Science"],
                    ["Accreditation", "Nurses and Midwives Council"],
                    ["Governance", "CHAM"],
                  ].map(([label, value]) => (
                    <div key={label} className="flex h-full min-h-28 flex-col justify-center rounded-lg border border-orange-100 bg-orange-50 px-3 py-4 text-center">
                      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-orange-800">{label}</p>
                      <p className="mt-1 text-sm font-semibold leading-snug text-slate-900">{value}</p>
                    </div>
                  ))}
                </div>
                <p className="mt-4 text-slate-700">The college welcomes applicants of all genders and backgrounds.</p>
              </>
            ) : null}
            {institutionSlug === "mulanje-mission-primary-school" ? (
              <p className="mt-6 text-slate-700">
                The school welcomes partners who can help with classrooms and teaching resources.
              </p>
            ) : null}
            {institutionSlug === "mulanje-mission-primary-school" ? (
              <div className="mt-auto pt-6 grid grid-cols-2 gap-3 sm:grid-cols-3" aria-label="Primary school facts">
                {[
                  ["Children", "4,000+"],
                  ["Education", "Free primary"],
                  ["Location", "Mulanje, Malawi"],
                ].map(([label, value]) => (
                  <div key={label} className="flex min-h-28 flex-col justify-center rounded-lg border border-orange-100 bg-orange-50 px-3 py-4 text-center">
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-orange-800">{label}</p>
                    <p className="mt-1 text-sm font-semibold leading-snug text-slate-900">{value}</p>
                  </div>
                ))}
              </div>
            ) : null}
            {institutionSlug === "mulanje-mission-secondary-school" ? (
              <div className="mt-auto pt-6" aria-label="School facts">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
                  {[
                    ["Established", "1990"],
                    ["Forms", "One to Four"],
                    ["Capacity", "450 students"],
                    ["Teaching staff", "18 teachers"],
                  ].map(([label, value]) => (
                    <div key={label} className="flex min-h-28 flex-col justify-center rounded-lg border border-orange-100 bg-orange-50 px-3 py-4 text-center">
                      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-orange-800">{label}</p>
                      <p className="mt-1 text-sm font-semibold leading-snug text-slate-900">{value}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
          {isHospital ? (
            <div className="grid gap-3">
              <div className="overflow-hidden rounded-xl border border-orange-200 bg-orange-50">
                <img
                  src="/mulanje-mission-hospital-campus.jpg"
                  alt="Aerial view of the Mulanje Mission Hospital campus"
                  className="aspect-[4/3] w-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </div>
          ) : isNursingCollege ? (
            <div className="overflow-hidden rounded-xl border border-orange-200">
              <img
                src="/mulanje-mission-nursing-college-detail.jpg"
                alt="Nursing and midwifery students at Mulanje Mission College of Nursing"
                className="aspect-[4/3] w-full object-cover"
                loading="lazy"
                decoding="async"
              />
            </div>
          ) : institutionSlug === "mulanje-mission-secondary-school" ? (
            <div className="h-full overflow-hidden rounded-xl border border-orange-200 bg-orange-50">
              <img
                src="/mulanje-mission-secondary-school.jpg"
                alt="Mulanje Mission Community Day Secondary School"
                className="h-full w-full object-cover"
                loading="lazy"
                decoding="async"
              />
            </div>
          ) : institutionSlug === "mulanje-mission-primary-school" ? (
            <div className="h-full overflow-hidden rounded-xl border border-orange-200 bg-orange-50">
              <img
                src="/mulanje-mission-primary-school-optimized.jpg"
                alt="Mulanje Mission Primary School"
                className="h-full w-full object-cover"
                loading="lazy"
                decoding="async"
              />
            </div>
          ) : institutionDetailsCard}
        </div>
      </div>
    </section>
    {institutionSlug !== "mulanje-mission-nursing-college" && institutionSlug !== "mulanje-mission-hospital" ? goalsVisionSection : null}
    {content?.standards ? <section className="bg-white py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">What we stand for</p>
          <h2 className="text-3xl font-semibold text-slate-900">{standardsHeading}</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {content.standards.map((standard) => <div key={standard} className="rounded-xl border border-orange-100 bg-white p-5"><p className="text-base text-slate-800">{standard}</p></div>)}
        </div>
      </div>
    </section> : null}
    {institutionSlug === "mulanje-mission-hospital" && content?.services ? <section className="bg-white py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Care</p>
          <h2 className="text-3xl font-semibold text-slate-900">Services we provide</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {content.services.map((service) => <div key={service} className="rounded-xl border border-orange-100 bg-white p-5"><p className="text-base font-medium text-slate-900">{service}</p></div>)}
        </div>
      </div>
    </section> : null}
    {institutionSlug === "mulanje-mission-nursing-college" && content?.programs ? <section className="bg-[#FFF7ED] py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <p className="mb-2 text-base font-bold uppercase tracking-[0.14em] text-orange-800">Study options</p>
          <h2 className="text-3xl font-semibold text-slate-900">Programmes</h2>
        </div>
        <p className="mb-6 text-center text-sm text-slate-600">Duration: contact admissions</p>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {content.programs.map((program) => {
            const [name, duration] = program.includes(" — Duration: ")
              ? program.split(" — Duration: ")
              : [program, null];
            return <div key={program} className="rounded-xl border border-orange-100 bg-white p-5 text-center">
              <p className="text-base font-semibold text-slate-900">{name}</p>
              {duration === "3 years" ? <p className="mt-2 text-sm font-medium text-orange-800">{duration}</p> : null}
            </div>;
          })}
        </div>
      </div>
    </section> : null}
    {institutionSlug === "mulanje-mission-nursing-college" && content?.application ? <section className="bg-white py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {content.entryRequirements ? <div className="mb-10 rounded-lg border border-orange-200 p-6">
          <div className="mb-6 text-center">
            <p className="mb-2 text-base font-bold uppercase tracking-[0.14em] text-orange-800">Admission information</p>
            <h2 className="text-3xl font-semibold text-slate-900">Entry requirements</h2>
          </div>
          <ul className="space-y-3 text-slate-700">
            {content.entryRequirements.map((requirement) => <li key={requirement} className="flex gap-3"><span className="mt-1 size-2 shrink-0 rounded-full bg-orange-600" aria-hidden /><span>{requirement}</span></li>)}
          </ul>
          <p className="mt-4 text-sm text-slate-600">Entry criteria may vary by intake.</p>
        </div> : null}
        <div className="mb-8 text-center">
          <p className="mb-2 text-base font-bold uppercase tracking-[0.14em] text-orange-800">How to apply</p>
          <h2 className="text-3xl font-semibold text-slate-900">Application process</h2>
        </div>
        <ol className="space-y-4">
          {content.application.map((step, index) => <li key={step} className="flex gap-4 rounded-xl border border-slate-200 bg-white p-4"><span className="flex size-8 items-center justify-center rounded-full bg-orange-600 text-sm font-semibold text-white">{index + 1}</span><p className="text-slate-700 leading-relaxed">{step}</p></li>)}
        </ol>
        <div className="mt-8 text-center">
          {content.contacts.find((contact) => contact.label === "College email") ? (
            <a
              href={`mailto:${content.contacts.find((contact) => contact.label === "College email")?.value}`}
              className="inline-flex min-h-12 items-center justify-center rounded-lg bg-orange-700 px-6 py-3 font-bold text-white transition-colors hover:bg-orange-800"
            >
              Contact the college admissions office
            </a>
          ) : null}
          <p className="mt-3 text-sm text-slate-600">
            {content.contacts.find((contact) => contact.label === "College office")?.value}
            {" · "}
            {content.contacts.find((contact) => contact.label === "College email")?.value}
          </p>
        </div>
      </div>
    </section> : null}
    {isNursingCollege ? <section className="bg-[#FFF7ED] py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <p className="mb-2 text-base font-bold uppercase tracking-[0.14em] text-orange-800">College office</p>
          <h2 className="text-3xl font-semibold text-slate-900">Leadership and administration</h2>
        </div>
        <div className={`grid grid-cols-1 gap-6 ${leadership.length > 1 ? "md:grid-cols-3" : ""}`}>
          {leadership.map((person) => <article key={person.id} className="overflow-hidden rounded-xl border border-orange-100 bg-white">
            <LeadershipPortrait person={person} />
            <div className="p-5 text-center">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-orange-800">{person.position}</p>
              <h3 className="mt-2 text-xl font-bold text-slate-900">{person.title}</h3>
            </div>
          </article>)}
        </div>
      </div>
    </section> : leadership.length > 0 ? <section className={institutionSlug === "mulanje-mission-primary-school" ? "bg-white py-16" : "bg-[#FFF7ED] py-16"}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Leadership</p>
          <h2 className="text-3xl font-semibold text-slate-900">Management team</h2>
        </div>
        <div className={institutionSlug === "mulanje-mission-secondary-school" || institutionSlug === "mulanje-mission-primary-school"
          ? "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:flex lg:flex-wrap lg:justify-center"
          : `grid grid-cols-1 gap-6 sm:grid-cols-2 ${isHospital ? "lg:grid-cols-3" : "lg:grid-cols-4"}`}>
          {leadership.map((person) => <article key={person.id} className={`bg-white rounded-xl shadow-sm overflow-hidden border border-slate-100 flex flex-col ${institutionSlug === "mulanje-mission-secondary-school" || institutionSlug === "mulanje-mission-primary-school" ? "lg:w-[calc((100%-3rem)/3)]" : ""}`}>
            <LeadershipPortrait person={person} />
            <div className={`p-4 flex flex-col flex-1 ${institutionSlug === "mulanje-mission-primary-school" ? "text-center" : ""}`}>
              <h2 className="text-base font-semibold text-slate-900 mb-2">{institutionLeaderName(person)}</h2>
              <p className="text-slate-800 text-sm font-medium mb-3">{institutionLeaderTitle(person)}</p>
              {person.showContactDetails && (person.contactEmail || person.contactPhone) ? <div className="mt-3 border-t border-slate-100 pt-3">{person.contactEmail ? <a className="block break-all text-xs text-orange-800 hover:underline" href={`mailto:${person.contactEmail}`}>{person.contactEmail}</a> : null}{person.contactPhone ? <a className="mt-1 block text-xs text-orange-800 hover:underline" href={`tel:${person.contactPhone}`}>{person.contactPhone}</a> : null}</div> : null}
            </div>
          </article>)}
        </div>
      </div>
    </section> : null}
    {isHospital ? <section className="bg-white py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Contact</p>
          <h2 className="text-3xl font-semibold text-slate-900">Hospital details</h2>
        </div>
        {institutionDetailsCard}
      </div>
    </section> : null}
  </div>;
}
