import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, PiggyBank, Sprout, Users } from "lucide-react";
import { Link, Navigate, useParams } from "react-router";
import { apiUrl } from "@/lib/apiBase";
import PageHeader from "../components/PageHeader";
import ProgrammeTeam from "../components/ProgrammeTeam";
import MediaImage from "../components/MediaImage";
import type { ProgrammePageContent } from "../data/programmeDefaults";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";
import { safeArticleHtml } from "../lib/safeArticleHtml";

const STEP_TITLES: Record<string, string[]> = {
  "widows-enterprise-groups": ["Form", "Fund", "Grow"],
  "beekeeping-training": ["Learn", "Start", "Harvest"],
};

const IMPACT_ITEMS: Record<string, Array<{ icon: typeof Sprout; title: string; detail: string }>> = {
  "widows-enterprise-groups": [
    { icon: Users, title: "Shared enterprise groups", detail: "Widows meet to plan, encourage one another, and share responsibility for their businesses." },
    { icon: Sprout, title: "Growing family livelihoods", detail: "Small businesses create income that supports households and builds independence." },
  ],
  "beekeeping-training": [
    { icon: Sprout, title: "Practical beekeeping skills", detail: "Groups learn hive care and practical methods for producing honey." },
    { icon: PiggyBank, title: "A sustainable source of income", detail: "The group can produce honey as a shared livelihood opportunity." },
  ],
};

export default function ProgrammeDetail() {
  const { programmeSlug } = useParams();
  const [page, setPage] = useState<{
    slug: string;
    status: "loading" | "ready" | "unavailable" | "not-found";
    programme: ProgrammePageContent | null;
  }>({ slug: "", status: "loading", programme: null });

  useEffect(() => {
    const slug = programmeSlug ?? "";
    if (!slug) {
      setPage({ slug, status: "not-found", programme: null });
      return;
    }
    const controller = new AbortController();
    setPage({ slug, status: "loading", programme: null });
    fetch(apiUrl(`/api/public/programmes/${slug}`), { signal: controller.signal })
      .then((response) => {
        if (response.status === 404) {
          setPage({ slug, status: "not-found", programme: null });
          return;
        }
        return response.ok ? response.json() : Promise.reject(new Error("programme"));
      })
      .then((data: ProgrammePageContent | undefined) => {
        if (data && !controller.signal.aborted) setPage({ slug, status: "ready", programme: data });
      })
      .catch(() => {
        if (!controller.signal.aborted) setPage({ slug, status: "unavailable", programme: null });
      });
    return () => controller.abort();
  }, [programmeSlug]);

  if (page.slug !== (programmeSlug ?? "") || page.status === "loading") {
    return <p role="status" className="px-4 py-16 text-center text-slate-700">Loading live project content…</p>;
  }
  if (page.status === "unavailable") {
    return (
      <main role="alert" className="mx-auto max-w-2xl px-6 py-20 text-center text-slate-900">
        <h1 className="text-2xl font-semibold">Project temporarily unavailable</h1>
        <p className="mt-3 text-slate-700">The live project content could not be loaded. Please try again later.</p>
        <Link to="/programmes" className="mt-5 inline-flex text-orange-800 underline underline-offset-4">Back to programmes</Link>
      </main>
    );
  }
  const programme = page.programme;
  if (page.status === "not-found" || !programme || programme.status === "Coming Soon") return <Navigate to="/programmes" replace />;

  const people = programme.team
    .filter((person) => !/^name to be confirmed|^to be announced$/i.test(person.name.trim()))
    .map((person) => {
      if (programme.slug === "disability-inclusive-livelihoods" && /^((?:mr\.?\s+)?)cosmas khebo$/i.test(person.name.trim())) {
        return { ...person, name: "Mr Cosmas Khebo", bio: "Coordinates programme activities and participant enquiries." };
      }
      if (programme.slug === "disability-inclusive-livelihoods" && /^((?:mrs\.?\s+)?)getrude mayo$/i.test(person.name.trim())) {
        return { ...person, name: "Mrs Getrude Mayo", bio: "Supports sign-language interpretation and accessible participation in programme activities." };
      }
      if (programme.slug === "widows-enterprise-groups" && /^((?:mrs\.?\s+)?)marry brown$/i.test(person.name.trim())) {
        return { ...person, name: "Mrs Marry Brown", bio: "Coordinates group activities and participant enquiries." };
      }
      if (programme.slug === "widows-enterprise-groups" && /^((?:mr\.?\s+)?)kajoti kelvin$/i.test(person.name.trim())) {
        return { ...person, name: "Mr Kajoti Kelvin", bio: "Supports enterprise learning and practical business skills." };
      }
      if (programme.slug === "beekeeping-training" && /^((?:mrs\.?\s+)?)enelesi tchayi$/i.test(person.name.trim())) {
        return { ...person, name: "Mrs Enelesi Tchayi", bio: "Coordinates beekeeping group activities and participant enquiries." };
      }
      if (programme.slug === "beekeeping-training" && /^((?:mr\.?\s+)?)abakasi faluku$/i.test(person.name.trim())) {
        return { ...person, name: "Mr Abakasi Faluku", bio: "Supports practical hive care and beekeeping training." };
      }
      return { ...person };
    });
  const displayTitle = ({
    "widows-enterprise-groups": "Widows’ enterprise groups",
    "beekeeping-training": "Beekeeping training",
  } as Record<string, string>)[programme.slug] ?? programme.title;
  const impactItems = IMPACT_ITEMS[programme.slug] ?? [];
  const stepTitles = STEP_TITLES[programme.slug] ?? ["Learn", "Build", "Grow"];
  const photos = programme.photos.slice(0, 3);

  return (
    <div>
      <PageHeader
        title={displayTitle}
        subtitle={programme.subtitle}
        imageUrl={programme.image ? (programme.image.startsWith("/media/") ? apiUrl(programme.image) : programme.image) : PAGE_HEADER_IMAGES.ministries}
        eyebrow={<Link to="/programmes" className="inline-flex items-center gap-2 text-sm text-amber-100 transition-colors hover:text-white"><ArrowLeft className="size-4" aria-hidden />Back to Programmes</Link>}
        className="text-center [&_h1]:mx-auto [&_p]:mx-auto"
      />
      <section className="bg-white py-16" aria-labelledby="programme-story-heading">
        <div className="mx-auto max-w-[750px] px-4 text-center sm:px-6 lg:px-8">
          <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">
            {programme.slug === "widows-enterprise-groups" ? "Enterprise" : programme.slug === "beekeeping-training" ? "Beekeeping" : "Full story"}
          </p>
          <h2 id="programme-story-heading" className="mb-5 text-3xl font-semibold text-slate-900">
            {programme.slug === "widows-enterprise-groups" ? "Small businesses, shared strength" : programme.slug === "beekeeping-training" ? "Hives, honey and shared income" : programme.storyHeading}
          </h2>
          <div
            className="text-left text-lg leading-relaxed text-slate-700 [&_div]:mb-4 [&_div:last-child]:mb-0 [&_h2]:mb-3 [&_h2]:mt-6 [&_h2]:text-2xl [&_h2]:font-semibold [&_h3]:mb-2 [&_h3]:mt-5 [&_h3]:text-xl [&_h3]:font-semibold [&_li]:ml-6 [&_li]:list-disc [&_ol_li]:list-decimal [&_p]:mb-4 [&_p:last-child]:mb-0 [&_ul]:mb-4 [&_ol]:mb-4"
            dangerouslySetInnerHTML={{ __html: safeArticleHtml(programme.story.join("\n\n")) }}
          />
        </div>
      </section>

      <section className="bg-white py-14 sm:py-16" aria-labelledby="programme-how-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 text-center">
            <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">
              {programme.slug === "widows-enterprise-groups" ? "The process" : programme.slug === "beekeeping-training" ? "Three steps" : "From learning to action"}
            </p>
            <h2 id="programme-how-heading" className="text-3xl font-semibold text-slate-900">
              {programme.slug === "widows-enterprise-groups" || programme.slug === "beekeeping-training" ? "How it works" : programme.approachHeading}
            </h2>
          </div>
          <ol className="mt-8 grid gap-7 md:grid-cols-3">
            {programme.approach.map((step, index) => (
              <li key={`${index}-${step}`} className="border-t-2 border-orange-300 pt-4">
                <div className="flex items-center gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-orange-700 text-sm font-semibold text-white">{String(index + 1).padStart(2, "0")}</span>
                  <h3 className="text-xl font-semibold text-slate-900">{stepTitles[index] ?? `Step ${index + 1}`}</h3>
                </div>
                <p className="mt-3 leading-relaxed text-slate-700">{step}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {impactItems.length > 0 ? (
        <section className="border-y border-orange-100 bg-orange-50 py-12" aria-labelledby="programme-impact-heading">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto mb-8 max-w-2xl text-center">
              <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">What members build</p>
              <h2 id="programme-impact-heading" className="text-3xl font-semibold text-slate-900">Change that reaches into everyday life</h2>
            </div>
            <div className={`grid gap-px overflow-hidden rounded-lg border border-orange-100 bg-orange-100 ${programme.slug === "widows-enterprise-groups" || programme.slug === "beekeeping-training" ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
              {impactItems.map(({ icon: Icon, title, detail }) => (
                <article key={title} className="bg-white p-5 sm:p-6">
                  <Icon className="mb-4 size-7 text-orange-700" aria-hidden />
                  <h3 className="font-semibold text-slate-900">{title}</h3>
                  <p className="mt-2 text-base leading-relaxed text-slate-700">{detail}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="bg-white py-14 sm:py-16" aria-labelledby="programme-photos-heading">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">
            {programme.slug === "beekeeping-training" ? "Photos" : "In the community"}
          </p>
          <h2 id="programme-photos-heading" className="text-3xl font-semibold text-slate-900">
            {programme.slug === "widows-enterprise-groups" ? "Our groups" : programme.slug === "beekeeping-training" ? "In the field" : "Learning together"}
          </h2>
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((photo, index) => (
              <MediaImage
                key={`${index}-${photo.src}`}
                src={photo.src.startsWith("/media/") ? apiUrl(photo.src) : photo.src}
                alt={photo.alt}
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className={`aspect-[4/3] w-full bg-slate-100 object-cover ${programme.slug === "widows-enterprise-groups" && index === 2 ? "object-[center_25%]" : ""}`}
              />
            ))}
          </div>
        </div>
      </section>

      <ProgrammeTeam people={people} />

      <section className="bg-white py-16 text-slate-900" aria-labelledby="programme-support-heading">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Get involved</p>
          <h2 id="programme-support-heading" className="text-3xl font-semibold">Help make participation possible</h2>
          <p className="mx-auto mt-3 max-w-2xl leading-relaxed text-slate-700">Contact the parish office to ask about participation, volunteering, or practical support.</p>
          <Link to="/contact" className="mt-5 inline-flex items-center gap-2 rounded-md bg-orange-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-orange-800">
            Contact the parish office <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </section>
    </div>
  );
}
