import { useEffect, useState } from "react";
import { ArrowRight, Megaphone } from "lucide-react";
import { Link } from "react-router";
import { apiUrl } from "@/lib/apiBase";
import MediaImage from "./MediaImage";
import type { ProgrammePageContent } from "../data/programmeDefaults";

export default function ProgrammeSpotlights() {
  const [programmes, setProgrammes] = useState<ProgrammePageContent[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");

  useEffect(() => {
    const controller = new AbortController();
    fetch(apiUrl("/api/public/programmes"), { signal: controller.signal })
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("programmes")))
      .then((data: { items: ProgrammePageContent[] }) => {
        if (controller.signal.aborted) return;
        setProgrammes(data.items.filter((programme) => programme.showOnHome));
        setStatus("ready");
      })
      .catch(() => { if (!controller.signal.aborted) setStatus("unavailable"); });
    return () => controller.abort();
  }, []);

  if (status === "loading") return <p role="status" className="self-center text-sm text-slate-600">Loading live projects…</p>;
  if (status === "unavailable") return <p role="alert" className="self-center text-sm text-slate-700">Live projects are temporarily unavailable.</p>;
  if (programmes.length === 0) return <p role="status" className="self-center text-sm text-slate-600">No published projects are available right now.</p>;

  return (
    <div className="grid h-full grid-cols-1">
      {programmes.map((programme) => {
        const projectPath = `/programmes/${programme.slug}`;

        return (
          <article key={programme.slug} className="flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-orange-100 bg-white shadow-sm">
            <div className="relative flex h-[200px] shrink-0 items-end bg-slate-200 px-3 py-2">
              <MediaImage src={programme.image.startsWith("/media/") ? apiUrl(programme.image) : programme.image} alt="" sizes="100vw" className="absolute inset-0 h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 to-transparent" aria-hidden />
              <div className="relative flex items-center gap-2">
                <span className="flex size-8 items-center justify-center rounded-full bg-orange-100 text-orange-700"><Megaphone className="size-4" aria-hidden /></span>
                <h3 className="text-xs font-semibold uppercase text-white">{programme.title}</h3>
              </div>
            </div>
            <div className="flex flex-1 flex-col p-5 text-[15px] text-gray-600">
              <div className="space-y-2 leading-relaxed">
                {programme.spotlightText.length > 0 ? programme.spotlightText.map((paragraph, index) => <p key={`${index}-${paragraph}`}>{paragraph}</p>) : <p>{programme.summary}</p>}
              </div>
              <Link to={projectPath} className="mt-auto inline-flex items-center gap-2 border-t border-orange-100 pt-4 text-[15px] font-semibold text-orange-700 hover:text-orange-900">
                View programme <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </article>
        );
      })}
    </div>
  );
}
