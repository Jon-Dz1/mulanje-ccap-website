import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Archive, ArrowRight, Megaphone } from "lucide-react";
import PageHeader from "../components/PageHeader";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";
import { apiUrl } from "@/lib/apiBase";

type NewsItem = { id: string; title: string; slug: string; authorName: string; publishedBy: string; excerpt: string; content: string; imageUrl: string; mediaType: "" | "image" | "video"; mediaUrl: string; publishedAt: string };

const LATEST_NEWS_LIMIT = 20;

function NewsMedia({ item }: { item: NewsItem }) {
  const url = item.mediaUrl || item.imageUrl;
  if (!url) return null;
  if (item.mediaType === "video") return <video src={url} controls className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100" />;
  return <img src={url} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100" loading="lazy" onError={(event) => { event.currentTarget.style.display = "none"; }} />;
}

export default function News() {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [error, setError] = useState(false);
  useEffect(() => {
    fetch(apiUrl("/api/public/news/all"))
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("news")))
      .then((data: { items: NewsItem[] }) => setItems(data.items))
      .catch(() => setError(true));
  }, []);

  const chronologicalItems = [...items].sort(
    (first, second) => new Date(second.publishedAt).getTime() - new Date(first.publishedAt).getTime(),
  );
  const latestItems = chronologicalItems.slice(0, LATEST_NEWS_LIMIT);
  const archiveYears = chronologicalItems.reduce<Array<{ year: number; months: Array<{ month: number; items: NewsItem[] }> }>>((years, item) => {
    const publishedDate = new Date(item.publishedAt);
    const year = publishedDate.getFullYear();
    const month = publishedDate.getMonth();
    let yearGroup = years.find((group) => group.year === year);
    if (!yearGroup) {
      yearGroup = { year, months: [] };
      years.push(yearGroup);
    }
    let monthGroup = yearGroup.months.find((group) => group.month === month);
    if (!monthGroup) {
      monthGroup = { month, items: [] };
      yearGroup.months.push(monthGroup);
    }
    monthGroup.items.push(item);
    return years;
  }, []);

  return <div>
    <PageHeader title="News" subtitle="Stories, updates, and faithful witness from Mulanje CCAP" imageUrl={PAGE_HEADER_IMAGES.about} />
    <section className="bg-slate-50 py-14">
      <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8">
        {error ? <p className="text-center text-slate-600">News is temporarily unavailable.</p> : items.length === 0 ? <div className="text-center py-12"><Megaphone className="size-12 text-orange-700 mx-auto mb-4" aria-hidden /><h2 className="text-2xl text-slate-900 mb-2">No news yet</h2><p className="text-slate-600">New parish stories will appear here.</p></div> : <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          <div className="min-w-0 lg:flex-[3]">
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {latestItems.map((item) => <article key={item.id} className="group relative aspect-[4/3] overflow-hidden border border-slate-200 bg-stone-900 shadow-sm transition duration-300 ease-out hover:-translate-y-1 hover:shadow-lg hover:shadow-orange-950/20 motion-reduce:transition-none motion-reduce:hover:transform-none"><NewsMedia item={item} /><div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent transition duration-300 group-hover:from-black/80" /><div className="absolute inset-x-0 bottom-0 p-4 text-white"><p className="mb-2 text-xs uppercase tracking-wide text-amber-200">{new Date(item.publishedAt).toLocaleDateString()}</p><h3 className="text-lg font-semibold leading-tight">{item.title}</h3><p className="mt-1 text-xs text-white/75">By {item.authorName || "Parish team"}{item.publishedBy ? ` · Published by ${item.publishedBy}` : ""}</p><Link to={`/news/${item.slug}`} className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-amber-200 hover:text-white">Read more <ArrowRight className="size-4" aria-hidden /></Link></div></article>)}
            </div>
          </div>
          <aside className="h-fit min-h-32 rounded-xl border border-orange-100 bg-white p-5 shadow-sm lg:mt-[76px] lg:min-w-[220px] lg:flex-1">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <Archive className="size-5 text-orange-700" aria-hidden />
              News archive
            </h2>
            <p className="mt-2 text-sm text-slate-600">Choose a year, then a month, to browse published stories.</p>
            <div className="mt-4 divide-y divide-slate-100">
              {archiveYears.map(({ year, months }) => (
                <details key={year} className="py-2">
                  <summary className="cursor-pointer text-sm font-medium text-slate-800 hover:text-orange-700">
                    {year} <span className="text-slate-500">({months.reduce((total, group) => total + group.items.length, 0)})</span>
                  </summary>
                  <div className="pl-3">
                    {months.map(({ month, items: monthItems }) => (
                      <details key={month} className="mt-2">
                        <summary className="cursor-pointer text-sm text-slate-700 hover:text-orange-700">
                          {new Date(year, month).toLocaleDateString(undefined, { month: "long" })} <span className="text-slate-500">({monthItems.length})</span>
                        </summary>
                        <ul className="mt-2 space-y-3 border-l border-orange-100 pl-3">
                          {monthItems.map((item) => (
                            <li key={item.id}>
                              <Link to={`/news/${item.slug}`} className="block text-sm leading-snug text-slate-600 hover:text-orange-700">
                                <span className="mb-1 block text-xs text-slate-400">{new Date(item.publishedAt).toLocaleDateString()}</span>
                                {item.title}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </details>
                    ))}
                  </div>
                </details>
              ))}
            </div>
          </aside>
        </div>}
      </div>
    </section>
  </div>;
}
