import { useEffect, useState } from "react";
import { Link } from "react-router";
import PageHeader from "../components/PageHeader";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";
import { apiUrl } from "@/lib/apiBase";

type Announcement = { id: string; title: string; message: string; mediaType: string; mediaUrl: string; linkUrl: string; linkLabel: string; publishedAt: string };

export default function Updates() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [expandedItems, setExpandedItems] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    fetch(apiUrl("/api/public/announcements"))
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("announcements")))
      .then((data: { items: Announcement[] }) => setItems(data.items))
      .catch(() => undefined);
  }, []);

  return (
    <div>
      <PageHeader title="Updates" subtitle="Announcements and parish news" imageUrl={PAGE_HEADER_IMAGES.about} />
      <section className="bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {items.length === 0 ? (
            <p className="text-slate-600">There are no announcements at the moment.</p>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {items.map((item) => {
                const hasImage = Boolean(item.mediaUrl) && item.mediaType !== "video";
                const splitLayout = hasImage && item.message.trim().length > 140;
                const canExpand = item.message.trim().length > 140;
                const isExpanded = expandedItems.has(item.id);
                const textContent = (
                  <div className="min-w-0 p-2.5">
                    <p className="text-xs text-orange-700">{new Date(item.publishedAt).toLocaleDateString()}</p>
                    <h2 className="mt-1 text-base font-semibold leading-snug text-slate-900">{item.title}</h2>
                    {item.message ? (
                      <p className={`mt-1.5 whitespace-pre-wrap text-sm leading-snug text-slate-700 ${canExpand && !isExpanded ? "line-clamp-4" : ""}`}>
                        {item.message}
                      </p>
                    ) : null}
                    {canExpand ? (
                      <button
                        type="button"
                        onClick={() => setExpandedItems((current) => {
                          const next = new Set(current);
                          if (next.has(item.id)) next.delete(item.id);
                          else next.add(item.id);
                          return next;
                        })}
                        className="mt-1.5 text-xs font-semibold text-orange-700 hover:text-orange-900"
                      >
                        {isExpanded ? "Show less" : "Read more"}
                      </button>
                    ) : null}
                    {item.linkUrl ? (
                      <Link className="mt-2 inline-block text-xs font-medium text-orange-700 hover:underline" to={item.linkUrl}>
                        {item.linkLabel || "Learn more"}
                      </Link>
                    ) : null}
                  </div>
                );

                return (
                  <article
                    key={item.id}
                    className={`min-w-0 overflow-hidden rounded-lg border border-orange-100 bg-white shadow-sm ${
                      splitLayout ? "lg:grid lg:grid-cols-[2fr_3fr] lg:items-start" : ""
                    }`}
                  >
                    {hasImage ? (
                      <img
                        className={splitLayout ? "h-28 w-full bg-orange-50 object-contain" : "max-h-28 w-full bg-orange-50 object-contain"}
                        src={item.mediaUrl}
                        alt=""
                      />
                    ) : item.mediaUrl && item.mediaType === "video" ? (
                      <video className="max-h-28 w-full object-cover" controls src={item.mediaUrl} />
                    ) : null}
                    {textContent}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}