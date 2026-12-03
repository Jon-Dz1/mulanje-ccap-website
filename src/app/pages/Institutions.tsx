import { Building2, GraduationCap, Hospital, Stethoscope } from "lucide-react";
import { Link } from "react-router";
import { useEffect, useState } from "react";
import { apiUrl } from "@/lib/apiBase";
import PageHeader from "../components/PageHeader";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";
import { institutionCategoryHeading, institutionCategoryLabel, institutionImageUrl, STANDARD_INSTITUTION_CATEGORIES } from "../lib/institutionCategories";

type Institution = { id: string; slug: string; name: string; category: string; description: string; details: string; imageUrl: string };

const INSTITUTION_LABELS: Record<string, string> = {
  "mulanje-mission-hospital": "Mulanje Mission Hospital",
  "mulanje-mission-nursing-college": "Mulanje Mission College of Nursing",
  "mulanje-mission-secondary-school": "Mulanje Mission Community Day Secondary School",
  "mulanje-mission-primary-school": "Mulanje Mission Primary School",
};

function categoryIcon(category: string) {
  switch (category.toLowerCase()) {
    case "hospital": return Hospital;
    case "school":
    case "college": return GraduationCap;
    case "clinic": return Stethoscope;
    default: return Building2;
  }
}

export default function Institutions() {
  const [items, setItems] = useState<Institution[]>([]);
  useEffect(() => {
    fetch(apiUrl("/api/public/institutions"))
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("institutions")))
      .then((data: { items: Institution[] }) => setItems(data.items))
      .catch(() => undefined);
  }, []);

  const groups = new Map<string, Institution[]>();
  for (const item of items) {
    const category = institutionCategoryLabel(item.category, item.slug);
    groups.set(category, [...(groups.get(category) ?? []), item]);
  }
  const categoryOrder = [...STANDARD_INSTITUTION_CATEGORIES, ...[...groups.keys()].filter((category) => !STANDARD_INSTITUTION_CATEGORIES.includes(category as typeof STANDARD_INSTITUTION_CATEGORIES[number])).sort((a, b) => a.localeCompare(b))];

  const renderCard = (item: Institution) => {
    const category = institutionCategoryLabel(item.category, item.slug);
    const Icon = categoryIcon(category);
    const label = INSTITUTION_LABELS[item.slug] ?? item.name;
    const imageUrl = institutionImageUrl(item.imageUrl, item.slug);
    return <Link key={item.id} to={`/institutions/${item.slug}`} className="group overflow-hidden rounded-lg border border-orange-100 bg-white shadow-sm transition-shadow hover:shadow-md">
      {imageUrl ? <img src={imageUrl} alt="" className="h-44 w-full object-cover" loading="lazy" /> : <div className="flex h-44 items-center justify-center bg-orange-50"><Icon className="size-16 text-orange-700" aria-hidden /></div>}
      <div className="p-6">
        <span className="mb-3 inline-flex rounded-full bg-orange-50 px-3 py-1 text-xs font-medium text-orange-800">{category}</span>
        <h2 className="mb-3 text-2xl text-slate-900 group-hover:text-orange-700">{label}</h2>
        <p className="text-slate-600">{item.description}</p>
        <span className="mt-5 inline-block font-medium text-orange-700">View details &rarr;</span>
      </div>
    </Link>;
  };

  return <div>
    <PageHeader title="Institutions" subtitle="Mission institutions serving Mulanje through health, education, and care" imageUrl={PAGE_HEADER_IMAGES.about} />
    <section className="bg-white py-12">
      <div className="mx-auto max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
        {categoryOrder.filter((category) => groups.has(category)).map((category) => {
          const Icon = categoryIcon(category);
          return <section key={category} aria-labelledby={`institution-category-${category.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}>
            <div className="mb-6 flex items-center gap-3">
              <Icon className="size-8 text-orange-700" aria-hidden />
              <h2 id={`institution-category-${category.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`} className="text-3xl text-slate-900">{institutionCategoryHeading(category)}</h2>
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{groups.get(category)?.map(renderCard)}</div>
          </section>;
        })}
      </div>
    </section>
  </div>;
}
