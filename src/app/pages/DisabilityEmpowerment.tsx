import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Clock3, MapPin, PersonStanding, PiggyBank, Sprout } from "lucide-react";
import { Link, Navigate } from "react-router";
import { apiUrl } from "@/lib/apiBase";
import PageHeader from "../components/PageHeader";
import ProgrammeTeam from "../components/ProgrammeTeam";
import type { ProgrammePageContent } from "../data/programmeDefaults";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";
import { safeArticleHtml } from "../lib/safeArticleHtml";

function programmeMediaUrl(url: string) {
  return url.startsWith("/media/") ? apiUrl(url) : url;
}

const IMPACT_ITEMS = [
  { icon: Sprout, title: "Sustainable livelihoods and employment", detail: "Practical skills and support for participants pursuing livelihoods." },
  { icon: PiggyBank, title: "Financial literacy and savings skills", detail: "Shared savings and business learning for informed financial choices." },
  { icon: PersonStanding, title: "Confidence and community participation", detail: "Inclusive learning that supports confidence and participation." },
];

const STEP_TITLES = ["Learn", "Build", "Grow"];

export default function DisabilityEmpowerment() {
  const [programme, setProgramme] = useState<ProgrammePageContent | null>(null);
  const [programmeLeaders, setProgrammeLeaders] = useState<ProgrammePageContent["team"]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable" | "not-found">("loading");

  useEffect(() => {
    const controller = new AbortController();
    fetch(apiUrl("/api/public/programmes/disability-inclusive-livelihoods"), { signal: controller.signal })
      .then((response) => {
        if (response.status === 404) {
          if (!controller.signal.aborted) setStatus("not-found");
          return null;
        }
        return response.ok ? response.json() : Promise.reject(new Error("programme"));
      })
      .then((data: ProgrammePageContent | null) => {
        if (!data || controller.signal.aborted) return;
        setProgramme(data);
        setProgrammeLeaders(data.team
          .filter((person) => person.name.trim() && !/^name to be confirmed$/i.test(person.name.trim()))
          .map((person) => {
            if (/^((?:mrs\.?\s+)?)getrude(?: mayo)?$/i.test(person.name.trim())) return {
              ...person,
              name: "Mrs Getrude Mayo",
              bio: "Supports sign-language interpretation and accessible participation in programme activities.",
            };
            if (/^((?:mr\.?\s+)?)cosmas khebo$/i.test(person.name.trim())) return {
              ...person,
              name: "Mr Cosmas Khebo",
              bio: "Coordinates programme activities and participant enquiries.",
            };
            return person;
          }));
        setStatus("ready");
      })
      .catch(() => { if (!controller.signal.aborted) setStatus("unavailable"); });
    return () => controller.abort();
  }, []);

  if (status === "loading") return <p role="status" className="px-4 py-16 text-center text-slate-700">Loading live project content…</p>;
  if (status === "unavailable") {
    return (
      <main role="alert" className="mx-auto max-w-2xl px-6 py-20 text-center text-slate-900">
        <h1 className="text-2xl font-semibold">Project temporarily unavailable</h1>
        <p className="mt-3 text-slate-700">The live project content could not be loaded. Please try again later.</p>
        <Link to="/programmes" className="mt-5 inline-flex text-orange-800 underline underline-offset-4">Back to programmes</Link>
      </main>
    );
  }
  if (status === "not-found" || !programme) return <Navigate to="/programmes" replace />;

  return (
    <div>
      <PageHeader
        title={programme.title}
        subtitle={programme.subtitle}
        imageUrl={programme.image ? programmeMediaUrl(programme.image) : PAGE_HEADER_IMAGES.ministries}
        eyebrow={<Link to="/programmes" className="inline-flex items-center gap-2 text-sm text-amber-100 transition-colors hover:text-white"><ArrowLeft className="size-4" aria-hidden />Back to Programmes</Link>}
        className="text-center [&_h1]:mx-auto [&_p]:mx-auto"
      />

      <section className="bg-white py-16">
        <div className="mx-auto max-w-[750px] px-4 text-center sm:px-6 lg:px-8">
          <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Full story</p>
          <h2 className="mb-5 text-3xl font-semibold text-slate-900">{programme.storyHeading}</h2>
          <div
            className="space-y-4 text-left text-lg leading-relaxed text-slate-700 [&_p]:mb-4 [&_p:last-child]:mb-0"
            dangerouslySetInnerHTML={{ __html: safeArticleHtml(programme.story.slice(0, 1).join("\n\n")) }}
          />
        </div>
      </section>

      <section className="bg-white py-14 sm:py-16" aria-labelledby="programme-how-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 text-center">
            <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">From learning to action</p>
            <h2 id="programme-how-heading" className="text-3xl font-semibold text-slate-900">{programme.approachHeading}</h2>
          </div>
          <div className="mt-8 grid gap-7 md:grid-cols-3">
            {programme.approach.map((step, index) => (
              <article key={`${index}-${step}`} className="border-t-2 border-orange-300 pt-4">
                <div className="flex items-center gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-orange-700 text-sm font-semibold text-white">{String(index + 1).padStart(2, "0")}</span>
                  <h3 className="text-xl font-semibold text-slate-900">{STEP_TITLES[index] ?? `Step ${index + 1}`}</h3>
                </div>
                <p className="mt-3 leading-relaxed text-slate-700">{step}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-orange-100 bg-orange-50 py-12" aria-labelledby="programme-impact-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-8 max-w-2xl text-center">
            <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">What members build</p>
            <h2 id="programme-impact-heading" className="text-3xl font-semibold text-slate-900">Change that reaches into everyday life</h2>
          </div>
          <div className="grid gap-px overflow-hidden rounded-lg border border-orange-100 bg-orange-100 sm:grid-cols-2 lg:grid-cols-3">
            {IMPACT_ITEMS.map(({ icon: Icon, title, detail }) => (
              <article key={title} className="bg-white p-5 sm:p-6">
                <Icon className="mb-4 size-7 text-orange-700" aria-hidden />
                <h3 className="font-semibold text-slate-900">{title}</h3>
                <p className="mt-2 text-base leading-relaxed text-slate-700">{detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white py-16" aria-labelledby="programme-classes-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-8 max-w-[750px] text-center">
            <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Faith and fellowship</p>
            <h2 id="programme-classes-heading" className="text-3xl font-semibold text-slate-900">Sunday classes</h2>
            <p className="mt-3 text-slate-600">Classes meet on Sundays. Ask the parish office for times.</p>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <article className="border-l-4 border-orange-500 bg-orange-50 p-6">
              <h3 className="text-xl font-semibold text-slate-900">Deaf classes</h3>
              <p className="mt-3 leading-relaxed text-slate-700">Practical sign-language learning, Bible teaching, worship participation, and inclusive fellowship for Deaf members and their families.</p>
            </article>
            <article className="border-l-4 border-orange-700 bg-[#FFF7ED] p-6">
              <h3 className="text-xl font-semibold text-slate-900">Visually impaired classes</h3>
              <p className="mt-3 leading-relaxed text-slate-700">Accessible Bible teaching, prayer, Christian fellowship, and support as visually impaired members grow in faith and service.</p>
            </article>
          </div>
          <div className="mt-6 grid gap-4 border-t border-slate-200 pt-5 sm:grid-cols-2">
            <p className="flex items-start gap-3 text-sm text-slate-700"><MapPin className="mt-0.5 size-5 shrink-0 text-orange-700" aria-hidden /><span><strong className="text-slate-900">Location:</strong> Mulanje Mission CCAP. Ask the parish team to confirm the room.</span></p>
            <p className="flex items-start gap-3 text-sm text-slate-700"><Clock3 className="mt-0.5 size-5 shrink-0 text-orange-700" aria-hidden /><span><strong className="text-slate-900">Coordinator/interpreter:</strong> Ask the parish office for current details.</span></p>
          </div>
        </div>
      </section>

      <section className="bg-white py-14 sm:py-16" aria-labelledby="programme-photos-heading">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">In the community</p>
          <h2 id="programme-photos-heading" className="text-3xl font-semibold text-slate-900">Learning together</h2>
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {programme.photos.slice(0, 3).map((photo, index) => (
                <img
                  key={`${index}-${photo.src}`}
                  src={programmeMediaUrl(photo.src)}
                  alt={photo.alt}
                  loading="lazy"
                  className="aspect-[4/3] w-full bg-slate-100 object-cover"
                />
              ))}
          </div>
        </div>
      </section>

      <ProgrammeTeam
        people={programmeLeaders}
      />

      <section className="bg-white py-16 text-slate-900" aria-labelledby="programme-support-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col items-center gap-5 text-center">
            <div className="max-w-2xl">
              <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Get involved</p>
              <h2 id="programme-support-heading" className="text-3xl font-semibold">Help make participation possible</h2>
              <p className="mt-3 leading-relaxed text-slate-700">Contact the parish office to reach the programme team or ask how to refer someone, volunteer, or provide practical support.</p>
            </div>
            <Link to="/contact" className="inline-flex shrink-0 items-center gap-2 rounded-md bg-orange-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-orange-800">
              Contact the parish office <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}