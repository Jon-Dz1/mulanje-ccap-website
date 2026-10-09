import { Building2, GraduationCap, Hospital } from "lucide-react";
import { Link } from "react-router";
import { useEffect, useState } from "react";
import { apiUrl } from "@/lib/apiBase";
import PageHeader from "../components/PageHeader";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";

type Institution = { id: string; slug: string; name: string; category: "hospital" | "school"; description: string; details: string; imageUrl: string };

const INSTITUTION_LABELS: Record<string, string> = {
  "mulanje-mission-hospital": "Mulanje Mission Hospital",
  "mulanje-mission-nursing-college": "Mulanje Mission College of Nursing",
  "mulanje-mission-secondary-school": "Mulanje Mission Community Day Secondary School (Mulanje Mission CDSS)",
  "mulanje-mission-primary-school": "Mulanje Mission Primary School",
};

const icons = { hospital: Hospital, school: GraduationCap };

export default function Institutions() {
  const [items, setItems] = useState<Institution[]>([]);
  useEffect(() => {
    fetch(apiUrl("/api/public/institutions"))
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("institutions")))
      .then((data: { items: Institution[] }) => setItems(data.items))
      .catch(() => undefined);
  }, []);
  const hospitals = items.filter((item) => item.category === "hospital");
  const schools = items.filter((item) => item.category === "school");
  const renderCard = (item: Institution) => {
    const Icon = icons[item.category];
    const label = INSTITUTION_LABELS[item.slug] ?? item.name;
    const imageUrl = item.imageUrl || (
      item.slug === "mulanje-mission-hospital" ? PAGE_HEADER_IMAGES.hospital
        : item.slug === "mulanje-mission-nursing-college" ? PAGE_HEADER_IMAGES.nursingCollege
          : item.slug === "mulanje-mission-secondary-school" ? PAGE_HEADER_IMAGES.secondarySchool
            : item.slug === "mulanje-mission-primary-school" ? PAGE_HEADER_IMAGES.primarySchool
              : ""
    );
    return <Link key={item.id} to={`/institutions/${item.slug}`} className="group bg-white border border-orange-100 rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow">
      {imageUrl ? <img src={imageUrl} alt="" className="h-44 w-full object-cover" loading="lazy" /> : <div className="h-44 bg-orange-50 flex items-center justify-center"><Icon className="size-16 text-orange-700" aria-hidden /></div>}
      <div className="p-6"><p className="text-xs uppercase tracking-wide text-orange-700 mb-2">{item.category}</p><h2 className="text-2xl text-slate-900 mb-3 group-hover:text-orange-700">{label}</h2><p className="text-slate-600">{item.description}</p><span className="inline-block mt-5 text-orange-700 font-medium">View details &rarr;</span></div>
    </Link>;
  };
  return <div>
    <PageHeader title="Institutions" subtitle="Mission institutions serving Mulanje through health, education, and care" imageUrl={PAGE_HEADER_IMAGES.about} />
    <section className="bg-white py-12"><div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="mb-12"><div className="flex items-center gap-3 mb-6"><Building2 className="size-8 text-orange-700" aria-hidden /><h2 className="text-3xl text-slate-900">Mulanje Mission Hospital</h2></div><div className="grid gap-6 md:grid-cols-2">{hospitals.map(renderCard)}</div></div>
      <div><div className="flex items-center gap-3 mb-6"><GraduationCap className="size-8 text-orange-700" aria-hidden /><h2 className="text-3xl text-slate-900">Schools</h2></div><div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{schools.map(renderCard)}</div></div>
    </div></section>
  </div>;
}
