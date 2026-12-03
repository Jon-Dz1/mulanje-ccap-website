import { UserRound } from "lucide-react";
import { apiUrl } from "@/lib/apiBase";
import MediaImage from "./MediaImage";
import type { ProgrammePerson } from "../data/programmePeople";
import { formatLeaderName } from "../data/leadership";

type ProgrammeTeamProps = {
  people: ProgrammePerson[];
  intro?: string;
};

export default function ProgrammeTeam({ people, intro }: ProgrammeTeamProps) {
  if (people.length === 0) return null;
  return (
    <section className="bg-[#FFF7ED] py-14 sm:py-16" aria-labelledby="programme-team-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-8 max-w-[750px] text-center">
          <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">People behind the programme</p>
          <h2 id="programme-team-heading" className="text-3xl font-semibold text-slate-900">Meet the team</h2>
          {intro ? <p className="mt-3 leading-relaxed text-slate-600">{intro}</p> : null}
        </div>
        <div className="mx-auto grid max-w-5xl gap-5 md:grid-cols-2">
          {people.map((person) => (
            <article key={`${person.role}-${person.name}`} className="grid gap-5 border-y border-orange-100 bg-white p-5 sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-center">
              <div className="flex aspect-square flex-col items-center justify-center gap-2 overflow-hidden bg-orange-50 px-3 text-orange-700">
                {person.imageUrl
                  ? <MediaImage src={person.imageUrl.startsWith("/media/") ? apiUrl(person.imageUrl) : person.imageUrl} alt={person.name} sizes="(max-width: 640px) 25vw, 128px" className="h-full w-full object-cover" />
                  : <UserRound className="size-14" strokeWidth={1.25} aria-hidden />}
              </div>
              <div>
                <p className="text-sm font-semibold uppercase text-orange-700">{person.role}</p>
                <h3 className="mt-1 text-xl font-semibold text-slate-900">{formatLeaderName(person.name, person.role)}</h3>
                <p className="mt-2 leading-relaxed text-slate-700">{person.bio}</p>
                {person.showContactDetails && (person.contactEmail || person.contactPhone) ? (
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    {person.contactEmail ? <a href={`mailto:${person.contactEmail}`} className="font-medium text-orange-700 hover:text-orange-900">{person.contactEmail}</a> : null}
                    {person.contactPhone ? <a href={`tel:${person.contactPhone.replace(/[^\d+]/g, "")}`} className="font-medium text-orange-700 hover:text-orange-900">{person.contactPhone}</a> : null}
                  </div>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
