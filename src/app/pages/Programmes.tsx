import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import { apiUrl } from "@/lib/apiBase";
import MediaImage from "../components/MediaImage";
import PageHeader from "../components/PageHeader";
import type { ProgrammePageContent } from "../data/programmeDefaults";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";

export default function Programmes() {
  const [programmes, setProgrammes] = useState<ProgrammePageContent[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");

  useEffect(() => {
    const controller = new AbortController();
    fetch(apiUrl("/api/public/programmes"), { signal: controller.signal })
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("programmes")))
      .then((data: { items: ProgrammePageContent[] }) => {
        if (controller.signal.aborted) return;
        setProgrammes(data.items);
        setStatus("ready");
      })
      .catch(() => { if (!controller.signal.aborted) setStatus("unavailable"); });
    return () => controller.abort();
  }, []);
  const visibleProgrammes = programmes.filter((programme) => programme.status !== "Coming Soon");

  return (
    <div>
      <PageHeader
        title="Programmes"
        subtitle="Practical initiatives that strengthen opportunity, participation, and community wellbeing."
        imageUrl={PAGE_HEADER_IMAGES.ministries}
        className="text-center [&_h1]:mx-auto [&_p]:mx-auto"
      />
      {status === "loading" ? <p role="status" className="bg-amber-50 px-4 py-3 text-center text-sm text-amber-900">Loading live projects…</p> : null}
      {status === "unavailable" ? <p role="alert" className="bg-amber-50 px-4 py-3 text-center text-sm text-amber-900">Projects are temporarily unavailable because the live project content could not be loaded. Please try again later.</p> : null}
      <section className="bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 text-center">
            <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Our work</p>
            <h2 className="text-3xl font-semibold text-slate-900">Programmes that change lives</h2>
          </div>
          <div>
            {status === "ready" ? visibleProgrammes.map((programme, index) => (
              <article key={programme.slug} className={`relative left-1/2 w-screen -translate-x-1/2 py-12 ${index % 2 === 1 ? "bg-[#FFF7ED]" : "bg-white"}`}>
                <div className="mx-auto grid max-w-7xl items-center gap-7 px-4 sm:px-6 md:grid-cols-2 md:gap-12 lg:px-8">
                  {programme.image ? (
                    <div className={`aspect-[5/3] max-h-[300px] overflow-hidden bg-slate-100 ${index % 2 === 1 ? "md:order-2" : ""}`}>
                      <MediaImage src={programme.image.startsWith("/media/") ? apiUrl(programme.image) : programme.image} alt="" sizes="(max-width: 768px) 100vw, 50vw" className={`h-full w-full object-cover ${index === 0 ? "object-[center_20%]" : ""}`} />
                    </div>
                  ) : null}
                  <div className={`${programme.status !== "Coming Soon" && index % 2 === 1 ? "md:order-1" : ""}`}>
                    <h2 className="text-2xl font-semibold leading-snug text-slate-900 sm:text-3xl">{programme.title}</h2>
                    <div className="mt-4 max-w-xl space-y-3 leading-relaxed text-slate-700">
                      <p>{programme.summary || programme.description[0] || programme.subtitle}</p>
                    </div>
                    {programme.status !== "Coming Soon" ? <Link to={`/programmes/${programme.slug}`} className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-orange-700 hover:text-orange-900">View programme <ArrowRight className="size-4" aria-hidden /></Link> : null}
                  </div>
                </div>
              </article>
            )) : null}
            {status === "ready" && visibleProgrammes.length === 0
              ? <p role="status" className="py-8 text-center text-slate-700">No published projects are available right now.</p>
              : null}
          </div>
        </div>
      </section>
      <section className="bg-[#FFF7ED] py-10 text-center text-slate-900 sm:py-12" aria-labelledby="programmes-contact-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 id="programmes-contact-heading" className="text-2xl font-semibold sm:text-3xl">Want to support or join a programme?</h2>
          <Link to="/contact" className="mt-5 inline-flex items-center gap-2 rounded-md bg-orange-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-orange-800">Contact the parish office <ArrowRight className="size-4" aria-hidden /></Link>
        </div>
      </section>
    </div>
  );
}
