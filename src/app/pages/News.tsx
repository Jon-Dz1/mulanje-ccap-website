import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Archive, ArrowRight, ChevronDown, Megaphone } from "lucide-react";
import PageHeader from "../components/PageHeader";
import MediaImage from "../components/MediaImage";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";
import { formatLeaderName } from "../data/leadership";
import { apiUrl } from "@/lib/apiBase";

type NewsItem = { id: string; title: string; slug: string; authorName: string; excerpt: string; content: string; imageUrl: string; imageAlt: string; mediaType: "" | "image" | "video"; mediaUrl: string; publishedAt: string };

const LATEST_NEWS_LIMIT = 6;
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sept", "Oct", "Nov", "Dec"];

function formatNewsDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getUTCDate()} ${MONTH_NAMES[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

function NewsMedia({ item }: { item: NewsItem }) {
  const url = item.mediaType === "image" ? item.imageUrl || item.mediaUrl : item.mediaUrl || item.imageUrl;
  if (!url) return null;
  if (item.mediaType === "video") return <video src={url} poster={item.imageUrl || undefined} controls preload="none" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100" />;
  return <MediaImage src={url} alt={item.imageAlt || item.title} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100" onError={(event) => { event.currentTarget.style.display = "none"; }} />;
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
    <PageHeader title="News" subtitle="Stories, updates, and faithful witness from Mulanje Mission CCAP" imageUrl={PAGE_HEADER_IMAGES.about} />
    <section className="bg-orange-50 py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <p className="eyebrow mb-2">Latest</p>
          <h2 className="text-3xl font-semibold text-slate-900">Recent stories</h2>
          <p className="mt-2 text-slate-600">News and faithful witness from across the parish.</p>
        </div>
        {error ? <p className="text-center text-slate-600">News is temporarily unavailable.</p> : items.length === 0 ? <div className="text-center py-12"><Megaphone className="size-12 text-orange-700 mx-auto mb-4" aria-hidden /><h2 className="text-2xl text-slate-900 mb-2">No news yet</h2><p className="text-slate-600">New parish stories will appear here.</p></div> : <div className="space-y-6">
          <aside className="rounded-xl border border-orange-100 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-full bg-orange-100 text-orange-700">
                <Archive className="size-4" aria-hidden />
              </span>
              <div>
                <h2 className="text-lg font-semibold text-slate-900">News archive</h2>
                <p className="text-sm text-slate-600">Browse stories by year and month.</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-3">
              {archiveYears.map(({ year, months }) => (
                <details key={year} className="group/year min-w-52 flex-1 rounded-lg border border-orange-100 bg-orange-50/50 px-3 py-2">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-slate-800 hover:text-orange-700">
                    <span>{year} <span className="font-normal text-slate-500">({months.reduce((total, group) => total + group.items.length, 0)})</span></span>
                    <ChevronDown className="size-4 shrink-0 text-orange-700 transition-transform group-open/year:rotate-180" aria-hidden />
                  </summary>
                  <div className="mt-2 min-w-52 pl-1">
                    {months.map(({ month, items: monthItems }) => (
                      <details key={month} className="group/month mt-2">
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-md px-2 py-1.5 text-sm text-slate-700 hover:bg-white hover:text-orange-700">
                          <span>{MONTH_NAMES[month]} <span className="text-slate-500">({monthItems.length})</span></span>
                          <ChevronDown className="size-3.5 shrink-0 transition-transform group-open/month:rotate-180" aria-hidden />
                        </summary>
                        <ul className="mt-2 space-y-3 border-l border-orange-100 pl-3">
                          {monthItems.map((item) => (
                            <li key={item.id}>
                              <Link to={`/news/${item.slug}`} className="block text-sm leading-snug text-slate-600 hover:text-orange-700">
                                <span className="mb-1 block text-xs text-slate-400">{formatNewsDate(item.publishedAt)}</span>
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
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {latestItems.map((item) => (
              <article key={item.id} className="group relative aspect-[4/3] overflow-hidden border border-orange-100 bg-stone-900 shadow-sm transition duration-300 ease-out hover:-translate-y-1 hover:shadow-lg hover:shadow-orange-950/20 motion-reduce:transition-none motion-reduce:hover:transform-none">
                <NewsMedia item={item} />
                <div className="absolute inset-x-0 bottom-0 h-[65%] bg-gradient-to-t from-black/95 via-black/75 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                  <span className="mb-2 inline-flex rounded bg-black/60 px-2 py-1 text-xs font-medium text-amber-100 ring-1 ring-white/25">
                    {formatNewsDate(item.publishedAt)}
                  </span>
                  <h3 className="text-lg font-semibold leading-tight drop-shadow-sm">{item.title}</h3>
                  <p className="mt-2 text-xs text-white/90">By {item.authorName ? formatLeaderName(item.authorName) : "Parish team"}</p>
                  <Link to={`/news/${item.slug}`} className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-amber-200 hover:text-white">
                    Read more <ArrowRight className="size-4" aria-hidden />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>}
      </div>
    </section>
  </div>;
}
