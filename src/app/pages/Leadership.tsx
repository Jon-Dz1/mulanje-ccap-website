import { Link } from "react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, UserRound } from "lucide-react";
import PageHeader from "../components/PageHeader";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";
import { getAdditionalLeadership, LEADERSHIP_ROLES } from "../data/leadership";
import { apiUrl } from "@/lib/apiBase";

type PublicLeader = typeof LEADERSHIP_ROLES[number] & { category?: string; contactConfigured?: boolean };

export default function Leadership() {
  const [people, setPeople] = useState<PublicLeader[]>(LEADERSHIP_ROLES);

  useEffect(() => {
    fetch(apiUrl("/api/public/leadership"))
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("leadership"))))
      .then((data: { items: PublicLeader[] }) => {
        if (data.items.length > 0) setPeople(data.items);
      })
      .catch(() => undefined);
  }, []);

  const additionalPeople = getAdditionalLeadership(people);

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

      <section className="bg-slate-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {additionalPeople.length === 0 ? <p className="text-center text-slate-600">There are no additional leadership roles to display at this time.</p> : null}
          {Object.entries(additionalPeople.reduce<Record<string, typeof additionalPeople>>((groups, person) => { const category = person.category || "Spiritual & Governing Leadership"; (groups[category] ??= []).push(person); return groups; }, {})).map(([category, group]) => <section key={category} className="mb-14 last:mb-0"><h2 className="text-2xl font-semibold text-slate-900 mb-6">{category}</h2><div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-10">
            {group.map((person) => (
              <article
                key={person.id}
                className="bg-white rounded-xl shadow-sm overflow-hidden border border-slate-100 flex flex-col"
              >
                <div className="aspect-[4/3] bg-orange-50 overflow-hidden flex items-center justify-center">
                  {person.imageUrl ? <img src={person.imageUrl} alt={person.name || person.title} className="w-full h-full object-cover" loading="lazy" /> : <UserRound className="size-20 text-orange-300" aria-hidden />}
                </div>
                <div className="p-6 flex flex-col flex-1">
                  <p className="text-xs uppercase tracking-wide text-orange-700 mb-1">Leader</p>
                  <h2 className="text-xl font-semibold text-slate-900 mb-2">{person.name || "Name to be confirmed"}</h2>
                  <p className="text-slate-700 text-sm font-medium mb-1">{person.title}</p>
                  <p className="text-orange-700 text-sm font-medium mb-3">{person.position}</p>
                  <p className="text-slate-600 text-sm leading-relaxed flex-1">{person.bio}</p>
                  <Link to={`/contact-leader?leaderId=${encodeURIComponent(person.id)}`} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-orange-700 hover:text-orange-900">
                    Contact this leader <ArrowLeft className="size-4 rotate-180" aria-hidden />
                  </Link>
                </div>
              </article>
            ))}
          </div></section>)}
        </div>
      </section>
    </div>
  );
}
