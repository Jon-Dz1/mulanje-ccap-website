import { useEffect, useState } from "react";
import { ArrowRight, BellPlus, ExternalLink, FilePlus2 } from "lucide-react";
import { Link } from "react-router";
import { apiUrl } from "@/lib/apiBase";

type ProgrammeUpdate = {
  id: string;
  type: "news" | "announcement";
  title: string;
  text: string;
  publishedAt: string;
  linkUrl: string;
};

export default function AdminProgrammes() {
  const [updates, setUpdates] = useState<ProgrammeUpdate[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch(apiUrl("/api/public/ministry-updates/disability-empowerment?limit=5"))
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("programme updates")))
      .then((data: { items: ProgrammeUpdate[] }) => setUpdates(data.items))
      .catch(() => setUpdates([]))
      .finally(() => setLoaded(true));
  }, []);

  return (
    <div className="max-w-5xl space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-white">Programmes</h1>
          <p className="mt-1 text-sm text-amber-200/75">Manage programme updates separately from church ministries.</p>
        </div>
        <Link to="/programmes" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm text-amber-100 hover:text-white">
          View public page <ExternalLink className="size-4" aria-hidden />
        </Link>
      </header>

      <section className="rounded-xl border border-orange-900/40 bg-black/25 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase text-amber-200/70">Disability-Inclusive Livelihoods Programme</p>
            <h2 className="mt-2 text-xl font-semibold text-white">Programme updates</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-amber-100/75">Programme news and announcements appear on this programme’s page only. Announcements may also appear in the homepage programme teaser.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/admin/news?ministrySlug=disability-empowerment" className="inline-flex items-center gap-2 rounded-md bg-orange-600 px-3 py-2 text-sm font-medium text-white hover:bg-orange-500"><FilePlus2 className="size-4" aria-hidden /> Write news</Link>
            <Link to="/admin/announcements?ministrySlug=disability-empowerment" className="inline-flex items-center gap-2 rounded-md border border-orange-700 px-3 py-2 text-sm font-medium text-amber-100 hover:bg-orange-900/40"><BellPlus className="size-4" aria-hidden /> Add announcement</Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="admin-programme-updates-heading">
        <h2 id="admin-programme-updates-heading" className="mb-4 text-lg font-semibold text-white">Recent published updates</h2>
        {!loaded ? <p className="text-sm text-amber-200/70">Loading updates...</p> : updates.length === 0 ? <p className="border-t border-orange-900/40 py-4 text-sm text-amber-200/70">No published updates are tagged to this programme yet.</p> : (
          <ul className="divide-y divide-orange-900/40 border-y border-orange-900/40">
            {updates.map((update) => (
              <li key={update.id} className="flex flex-wrap items-start justify-between gap-3 py-4">
                <div>
                  <p className="text-xs uppercase text-amber-200/60">{update.type} · {new Date(update.publishedAt).toLocaleDateString()}</p>
                  <p className="mt-1 font-medium text-white">{update.title}</p>
                  <p className="mt-1 line-clamp-2 text-sm text-amber-100/70">{update.text}</p>
                </div>
                {update.linkUrl ? <a href={update.linkUrl} target={/^https?:\/\//i.test(update.linkUrl) ? "_blank" : undefined} rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-1 text-sm text-amber-200 hover:text-white">Open <ArrowRight className="size-4" aria-hidden /></a> : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}