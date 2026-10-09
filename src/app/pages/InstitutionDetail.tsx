import { ArrowLeft, GraduationCap, Hospital, UserRound } from "lucide-react";
import { Link, Navigate, useParams } from "react-router";
import { useEffect, useState } from "react";
import { apiUrl } from "@/lib/apiBase";
import { SITE } from "../site";
import PageHeader from "../components/PageHeader";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";

type InstitutionLeadership = { id: string; name: string; title: string; position: string; bio: string; contactEmail: string; contactPhone: string; imageUrl: string; published: boolean; sortOrder: number };
type Institution = { name: string; category: "hospital" | "school"; description: string; details: string; imageUrl: string; officeEmail: string; officePhone: string; leadership: InstitutionLeadership[] };

function LeadershipPortrait({ person }: { person: InstitutionLeadership }) {
  const [imageFailed, setImageFailed] = useState(false);
  return <div className="aspect-[4/3] bg-orange-50 overflow-hidden flex items-center justify-center">
    {person.imageUrl && !imageFailed
      ? <img src={person.imageUrl} alt={person.name || person.title} className="h-full w-full object-cover" loading="lazy" onError={() => setImageFailed(true)} />
      : <UserRound className="size-16 text-orange-300" aria-hidden />}
  </div>;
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
    overview: "Mulanje Mission Hospital serves the wider community through clinical care, maternity and inpatient services, outreach, and health education in line with the mission of Mulanje CCAP.",
    goals: [
      "Provide accessible, affordable, and compassionate patient care.",
      "Strengthen maternal, child, and community health services.",
      "Support professional practice and local health service improvement.",
      "Deliver Christ-centered service that responds to human need with dignity and respect.",
    ],
    vision: "To be a trusted centre of healing, service, and community health transformation in Mulanje and beyond.",
    credentials: [
      { label: "Founded", value: "Mission dates to the late 1800s; the hospital has operated continuously on its current site since 1928." },
      { label: "Beds", value: "220 beds" },
      { label: "Catchment", value: "72 villages; approximately 80,000-100,000 people in the immediate local catchment" },
      { label: "Governance", value: "Operates under the Health Board of CCAP Blantyre Synod, with independent audit by Graham Carr Ltd, Blantyre." },
      { label: "CHAM affiliation", value: "Status to be confirmed with the hospital; mission hospitals in Malawi often work within the wider CHAM framework alongside government partnerships." },
    ],
    standards: [
      "Compassionate patient-centered care",
      "Respect for confidentiality, dignity, and cultural sensitivity",
      "Safe clinical practice and professional accountability",
      "Timely referral and community-focused health support",
    ],
    services: [
      "Maternity, labour and postnatal care",
      "Paediatric ward",
      "Surgical and general medical services",
      "Outpatient department",
      "HIV/AIDS and TB care",
      "Maternal and child health, including cervical cancer screening",
      "Non-communicable disease clinics",
      "Community and environmental health outreach",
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
      { label: "Hospital mobile (no landline)", value: "+265 8870 00703", href: "tel:+265887000703" },
      { label: "Hospital email", value: "info@mmh.mw", href: "mailto:info@mmh.mw" },
      { label: "Director email", value: "director@mmh.mw", href: "mailto:director@mmh.mw" },
    ],
  },
  "mulanje-mission-nursing-college": {
    displayName: "Mulanje Mission College of Nursing",
    subtitle: "Training nurses and health workers for compassionate, mission-rooted service.",
    imageUrl: PAGE_HEADER_IMAGES.nursingCollege,
    logoUrl: MMH_LOGO_URL,
    overview: "Mulanje Mission College of Nursing prepares men and women to serve with professionalism, empathy, and sound clinical practice in Malawi's health sector and beyond.",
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
      "Diploma in Nursing and Midwifery - 3 years",
      "Diploma in Public Health - duration not published",
      "Diploma in Nutrition and Food Science - duration not published",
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
      "Contact admissions to confirm selection, fees, and programme start dates.",
    ],
    contacts: [
      { label: "Location", value: SITE.addressLines.join(", ") },
      { label: "College office", value: "+265 (0) 998 830 060", href: "tel:+265998830060" },
      { label: "College office (alternate)", value: "+265 (0) 887 528 755", href: "tel:+265887528755" },
      { label: "College principal", value: "+265 8888 77066", href: "tel:+265888877066" },
      { label: "College principal (alternate)", value: "+265 9995 38566", href: "tel:+265999538566" },
      { label: "College email", value: "mjnursing@gmail.com", href: "mailto:mjnursing@gmail.com" },
    ],
  },
  "mulanje-mission-secondary-school": {
    displayName: "Mulanje Mission Community Day Secondary School (Mulanje Mission CDSS)",
    subtitle: "Coeducational Community Day Secondary School",
    imageUrl: PAGE_HEADER_IMAGES.secondarySchool,
    overview: "Mulanje Mission Community Day Secondary School is a coeducational Community Day Secondary School in Mulanje, Malawi. Established in 1990, it offers Form One to Form Four education and serves learners from more than twelve surrounding villages.",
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
    subtitle: "Primary school serving the Mulanje Mission community.",
    imageUrl: PAGE_HEADER_IMAGES.primarySchool,
    overview: "Mulanje Mission Primary School is a mission-run primary school serving more than 4,000 children from the surrounding community with free primary education in line with national policy.",
    goals: [
      "Provide free, accessible primary education.",
      "Improve staffing and classroom conditions through partnerships.",
      "Nurture literacy, numeracy, and Christian values.",
    ],
    vision: "To give every child a strong foundation for learning and future growth.",
    credentials: [
      { label: "Type", value: "Primary school, part of the Mulanje Mission institutions" },
      { label: "Enrollment", value: "Over 4,000 pupils" },
      { label: "Fees", value: "Free, in line with national policy" },
      { label: "Facilities", value: "Classrooms supported by partner-church renovation projects" },
      { label: "Known challenge", value: "Significant understaffing and overcrowded classes" },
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
      { label: "Phone", value: SITE.phoneDisplay, href: `tel:${SITE.phoneTel}` },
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
  const Icon = item.category === "hospital" ? Hospital : GraduationCap;
  const leadership = item.leadership;
  const content = institutionSlug ? INSTITUTION_CONTENT[institutionSlug] : undefined;
  const details = content?.overview ?? item.details;
  const pageTitle = content?.displayName ?? item.name;
  const pageSubtitle = content?.subtitle ?? item.description;
  const isHospital = institutionSlug === "mulanje-mission-hospital";
  const isNursingCollege = institutionSlug === "mulanje-mission-nursing-college";
  const standardsHeading = institutionSlug === "mulanje-mission-hospital" ? "Our values" : "Standards they provide";
  const goalsVisionSection = content ? <section className="bg-slate-50 py-16">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h3 className="text-xl font-semibold text-slate-900 mb-4">{content.mission ? "Mission & values" : "Our goals"}</h3>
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
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h3 className="text-xl font-semibold text-slate-900 mb-4">Vision</h3>
          <p className="text-slate-700 leading-relaxed">{content.vision}</p>
        </div>
      </div>
    </div>
  </section> : null;
  const institutionDetailsCard = <div className="rounded-xl border border-orange-200 bg-orange-50 p-6">
    {content?.logoUrl ? <img src={content.logoUrl} alt={`${pageTitle} logo`} className="mb-4 h-24 w-auto max-w-full object-contain object-left" /> : null}
    <h2 className="text-xl font-semibold text-slate-900 mb-3">Mission institution</h2>
    <p className="text-slate-700">This institution is part of the wider mission and service witness connected with Mulanje CCAP.</p>
    {(content?.contacts ?? []).length > 0 ? <div className="mt-5 border-t border-orange-200 pt-4">{content?.contacts.map((contact) => contact.href ? <a key={contact.label} className="mt-2 block text-sm text-orange-800 hover:underline" href={contact.href}>{contact.label}: {contact.value}</a> : <p key={contact.label} className="mt-2 text-sm text-slate-700"><span className="font-semibold text-slate-900">{contact.label}:</span> {contact.value}</p>)}{item.officeEmail || item.officePhone ? <div className="mt-3 border-t border-orange-100 pt-3">{item.officeEmail ? <a className="mt-2 block break-all text-sm text-orange-800 hover:underline" href={`mailto:${item.officeEmail}`}>{item.officeEmail}</a> : null}{item.officePhone ? <a className="mt-1 block text-sm text-orange-800 hover:underline" href={`tel:${item.officePhone}`}>{item.officePhone}</a> : null}</div> : null}</div> : (item.officeEmail || item.officePhone ? <div className="mt-5 border-t border-orange-200 pt-4"><h3 className="font-semibold text-slate-900">Office contact</h3>{item.officeEmail ? <a className="mt-2 block break-all text-sm text-orange-800 hover:underline" href={`mailto:${item.officeEmail}`}>{item.officeEmail}</a> : null}{item.officePhone ? <a className="mt-1 block text-sm text-orange-800 hover:underline" href={`tel:${item.officePhone}`}>{item.officePhone}</a> : null}</div> : null)}
  </div>;

  return <div>
    <PageHeader title={pageTitle} subtitle={pageSubtitle} imageUrl={content?.imageUrl || item.imageUrl || PAGE_HEADER_IMAGES.about} eyebrow={<Link to="/institutions" className="inline-flex items-center gap-2 text-amber-100 hover:text-white"><ArrowLeft className="size-4" aria-hidden /> All institutions</Link>} />
    <section className="bg-white py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.2fr_0.8fr] items-start">
          <div>
            <Icon className="size-14 text-orange-700 mb-5" aria-hidden />
            <h2 className="text-3xl text-slate-900 mb-5">About {pageTitle}</h2>
            <p className="text-lg leading-relaxed text-slate-700 whitespace-pre-wrap">{details}</p>
            {institutionSlug === "mulanje-mission-hospital" ? <p className="mt-6 text-base leading-relaxed text-slate-700">
              Founded: Mission dates to the late 1800s; the hospital has operated continuously on its current site since 1928. Beds: 220 beds. Catchment: 72 villages; approximately 80,000-100,000 people in the immediate local catchment. Governance: Operates under the Health Board of CCAP Blantyre Synod, with independent audit by Graham Carr Ltd, Blantyre. CHAM affiliation: Status to be confirmed with the hospital; mission hospitals in Malawi often work within the wider CHAM framework alongside government partnerships.
            </p> : null}
            {institutionSlug === "mulanje-mission-secondary-school" ? <div className="mt-6 space-y-4 text-slate-700">
              <p>Mulanje Mission Community Day Secondary School is a coeducational Community Day Secondary School in Mulanje, Malawi. It was established in 1990 and currently offers Form One to Form Four education.</p>
              <p>The school serves learners from more than twelve surrounding villages and is equipped with classrooms, a library, a computer laboratory, and a science laboratory. It has a student capacity of 450 and a teaching staff of 18 teachers.</p>
            </div> : null}
            {institutionSlug === "mulanje-mission-primary-school" ? <div className="mt-6 space-y-4 text-slate-700">
              <p>Mulanje Mission Primary School is part of the wider Mulanje Mission institutions and serves more than 4,000 children from the surrounding community through free primary education in line with national policy.</p>
              <p>The school has benefited from partner-church renovation projects and ongoing support for classroom improvement, although staffing shortages and overcrowded classes remain a known challenge in the wider primary education context.</p>
            </div> : null}
            {institutionSlug === "mulanje-mission-secondary-school" ? <section className="mt-6 rounded-lg border border-orange-200 bg-orange-50 p-5" aria-labelledby="credentials-heading">
              <h3 id="credentials-heading" className="text-base font-semibold text-slate-900 mb-3">School Overview</h3>
              <p className="text-sm font-medium text-orange-900">MANEB registration: to be confirmed with the school</p>
            </section> : null}
            {institutionSlug === "mulanje-mission-primary-school" ? <section className="mt-6 rounded-lg border border-orange-200 bg-orange-50 p-5" aria-labelledby="credentials-heading">
              <h3 id="credentials-heading" className="text-base font-semibold text-slate-900 mb-3">School Overview</h3>
              <p className="text-sm leading-relaxed text-slate-700">Free primary education serving the wider Mulanje Mission community.</p>
            </section> : null}
          </div>
          {isHospital ? (
            <div className="grid gap-3 md:mt-[8.5rem]">
              <div className="overflow-hidden rounded-xl border border-orange-200 bg-orange-50">
                <img
                  src="/mulanje-mission-hospital-campus.jpg"
                  alt="Aerial view of the Mulanje Mission Hospital campus"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
            </div>
          ) : isNursingCollege ? (
            <div className="overflow-hidden rounded-xl border border-orange-200">
              <img
                src="/mulanje-mission-nursing-college-detail.jpg"
                alt="Nursing and midwifery students at Mulanje Mission College of Nursing"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          ) : isNursingCollege ? (
            <div className="overflow-hidden rounded-xl border border-orange-200">
              <img
                src="/mulanje-mission-nursing-college-detail.jpg"
                alt="Nursing and midwifery students at Mulanje Mission College of Nursing"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          ) : institutionDetailsCard}
        </div>
      </div>
    </section>
    {institutionSlug !== "mulanje-mission-nursing-college" && institutionSlug !== "mulanje-mission-hospital" ? goalsVisionSection : null}
    {content?.standards ? <section className="bg-white py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-semibold text-slate-900 mb-6">{standardsHeading}</h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {content.standards.map((standard) => <div key={standard} className="rounded-xl border border-slate-200 bg-slate-50 p-5"><p className="text-base text-slate-700">{standard}</p></div>)}
        </div>
      </div>
    </section> : null}
    {institutionSlug === "mulanje-mission-hospital" && content?.services ? <section className="bg-slate-50 py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-semibold text-slate-900 mb-6">Services we provide</h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {content.services.map((service) => <div key={service} className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-base text-slate-700">{service}</p></div>)}
        </div>
      </div>
    </section> : null}
    {institutionSlug === "mulanje-mission-nursing-college" && content?.programs ? <section className="bg-white py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-semibold text-slate-900 mb-6">Programmes</h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {content.programs.map((program) => <div key={program} className="rounded-xl border border-orange-100 bg-orange-50 p-5"><p className="text-base font-semibold text-slate-900">{program}</p></div>)}
        </div>
          <p className="mt-4 text-sm text-slate-600">The public college information does not state durations for Public Health or Nutrition and Food Science; confirm these with admissions for the current intake. <a className="text-orange-800 underline underline-offset-2" href="https://mmh.mw/what-we-do/mmcn/" target="_blank" rel="noreferrer">See college admissions information</a>.</p>
      </div>
    </section> : null}
    {institutionSlug === "mulanje-mission-nursing-college" && content?.application ? <section className="bg-slate-50 py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {content.entryRequirements ? <div className="mb-10 rounded-lg border border-orange-200 bg-orange-50 p-6">
          <h2 className="text-2xl font-semibold text-slate-900 mb-4">Entry requirements</h2>
          <ul className="space-y-3 text-slate-700">
            {content.entryRequirements.map((requirement) => <li key={requirement} className="flex gap-3"><span className="mt-1 size-2 shrink-0 rounded-full bg-orange-600" aria-hidden /><span>{requirement}</span></li>)}
          </ul>
          <p className="mt-4 text-sm text-slate-600">Confirm these criteria and any intake-specific requirements with the college before applying.</p>
        </div> : null}
        <h2 className="text-2xl font-semibold text-slate-900 mb-6">Application process</h2>
        <ol className="space-y-4">
          {content.application.map((step, index) => <li key={step} className="flex gap-4 rounded-xl border border-slate-200 bg-white p-4"><span className="flex size-8 items-center justify-center rounded-full bg-orange-600 text-sm font-semibold text-white">{index + 1}</span><p className="text-slate-700 leading-relaxed">{step}</p></li>)}
        </ol>
      </div>
    </section> : null}
    {leadership ? <section className="bg-slate-50 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-semibold text-slate-900 mb-6">Management team</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {leadership.map((person) => <article key={person.id} className="bg-white rounded-xl shadow-sm overflow-hidden border border-slate-100 flex flex-col">
            <LeadershipPortrait person={person} />
            <div className="p-4 flex flex-col flex-1">
              <p className="text-[10px] uppercase tracking-wide text-orange-700 mb-1">Leader</p>
              <h2 className="text-base font-semibold text-slate-900 mb-2">{institutionSlug === "mulanje-mission-nursing-college" && person.title.toLowerCase() === "principal" ? "Mr. Keith Lipato" : person.name}</h2>
              <p className="text-slate-700 text-xs font-medium mb-1">{person.title}</p>
              <p className="text-orange-700 text-xs font-medium mb-3">{person.position}</p>
              <p className="text-slate-600 text-xs leading-relaxed flex-1">{person.bio}</p>
              {person.contactEmail || person.contactPhone ? <div className="mt-3 border-t border-slate-100 pt-3">{person.contactEmail ? <a className="block break-all text-xs text-orange-800 hover:underline" href={`mailto:${person.contactEmail}`}>{person.contactEmail}</a> : null}{person.contactPhone ? <a className="mt-1 block text-xs text-orange-800 hover:underline" href={`tel:${person.contactPhone}`}>{person.contactPhone}</a> : null}</div> : null}
            </div>
          </article>)}
        </div>
      </div>
    </section> : null}
    {isHospital ? <section className="bg-white pb-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="mb-6 text-2xl font-semibold text-slate-900">Hospital details</h2>
        {institutionDetailsCard}
      </div>
    </section> : null}
  </div>;
}
