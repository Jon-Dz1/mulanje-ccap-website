import { Link } from "react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, UserRound } from "lucide-react";
import PageHeader from "../components/PageHeader";
import MediaImage from "../components/MediaImage";
import { Button } from "../components/ui/button";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";
import { formatLeaderName, getLeadershipDisplayTitle, getLeaderPhotoPositionClass } from "../data/leadership";
import { apiUrl } from "@/lib/apiBase";

type PublicLeader = {
  id: string;
  name: string;
  title: string;
  position: string;
  imageUrl: string;
  category?: string;
  contactEmail?: string;
  contactPhone?: string;
  showContactDetails?: boolean;
  contactConfigured?: boolean;
};

function getCategoryHeading(category: string): string {
  if (category === "Optional Parish Contacts") return "Communications and prayer";
  return category
    .replace(/&/g, "and")
    .toLowerCase()
    .replace(/^./, (letter) => letter.toUpperCase());
}

export default function Leadership() {
  const [people, setPeople] = useState<PublicLeader[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");

  useEffect(() => {
    const controller = new AbortController();
    fetch(apiUrl("/api/public/leadership"), { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("leadership"))))
      .then((data: { items: PublicLeader[] }) => {
        if (controller.signal.aborted) return;
        if (!Array.isArray(data.items)) throw new Error("Invalid leadership response");
        setPeople(data.items);
        setStatus("ready");
      })
      .catch(() => { if (!controller.signal.aborted) setStatus("unavailable"); });
    return () => controller.abort();
  }, []);

  const groups = Object.entries(people.reduce<Record<string, typeof people>>((grouped, person) => {
    const category = person.category || "Spiritual & Governing Leadership";
    (grouped[category] ??= []).push(person);
    return grouped;
  }, {}));

  return (
    <div>
      <PageHeader
        title="Leadership structures"
        imageUrl={PAGE_HEADER_IMAGES.leadership}
        eyebrow={
          <Link
            to="/about"
            className="inline-flex items-center gap-2 text-amber-100 hover:text-white text-sm transition-colors"
          >
            <ArrowLeft className="size-4" aria-hidden />
            Back to About
          </Link>
        }
      />

      {status === "loading" ? <p role="status" className="bg-white py-12 text-center text-slate-600">Loading leadership...</p> : null}
      {status === "unavailable" ? <p role="alert" className="bg-white py-12 text-center text-slate-600">Leadership information is temporarily unavailable.</p> : null}
      {status === "ready" && groups.length === 0 ? (
        <section className="bg-white py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <p className="text-center text-slate-600">There are no leadership records to display.</p>
          </div>
        </section>
      ) : null}
      {status === "ready" ? groups.map(([category, group], index) => {
        const isLastGroup = index === groups.length - 1;
        return (
          <section key={category} className={`${index % 2 === 0 ? "bg-white" : "bg-[#FFF7ED]"} py-16`}>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="mx-auto mb-8 max-w-[750px] text-center">
                <h2 className="text-3xl font-semibold text-slate-900">{getCategoryHeading(category)}</h2>
              </div>
              <div className="flex flex-wrap justify-center gap-6">
                {group.map((person) => (
                  <article
                    key={person.id}
                    className="flex w-full flex-col overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm sm:w-[calc(50%-12px)] lg:w-[calc(25%-18px)]"
                  >
                    <div className="flex h-[200px] items-center justify-center overflow-hidden bg-orange-50">
                      {person.imageUrl ? <MediaImage src={person.imageUrl} alt={person.name || person.title} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" className={`h-full w-full object-cover ${getLeaderPhotoPositionClass(person.name)}`} /> : <UserRound className="size-14 text-orange-400" strokeWidth={1.5} aria-hidden />}
                    </div>
                    <div className="p-6 flex flex-col flex-1">
                      <h3 className="mb-1 text-xl font-semibold text-slate-900">{person.name ? formatLeaderName(person.name, person.title, person.position) : getLeadershipDisplayTitle(person.title)}</h3>
                      {person.name ? <p className="mb-1 text-lg font-semibold text-slate-900">{getLeadershipDisplayTitle(person.title)}</p> : null}
                      {person.showContactDetails && (person.contactEmail || person.contactPhone) ? (
                        <div className="mt-4 space-y-1 text-sm">
                          {person.contactEmail ? <a href={`mailto:${person.contactEmail}`} className="block break-all text-orange-700 hover:text-orange-900">{person.contactEmail}</a> : null}
                          {person.contactPhone ? <a href={`tel:${person.contactPhone}`} className="block text-orange-700 hover:text-orange-900">{person.contactPhone}</a> : null}
                        </div>
                      ) : null}
                    </div>
                  </article>
                ))}
              </div>
              {isLastGroup ? (
                <div className="mt-10 flex justify-center">
                  <Button asChild size="lg" className="rounded-lg">
                    <Link to="/contact">Contact the parish office</Link>
                  </Button>
                </div>
              ) : null}
            </div>
          </section>
        );
      }) : null}
    </div>
  );
}
