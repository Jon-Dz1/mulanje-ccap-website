import { useEffect, useState } from "react";
import { CalendarDays } from "lucide-react";
import PageHeader from "../components/PageHeader";
import MediaImage from "../components/MediaImage";
import { apiUrl } from "@/lib/apiBase";

type Announcement = {
  id: string;
  title: string;
  message: string;
  mediaType: string;
  mediaUrl: string;
  linkUrl: string;
  linkLabel: string;
  publishedAt: string;
  eventDate?: string | null;
  expiresAt?: string | null;
};

function displayAnnouncement(item: Announcement): Announcement {
  if (item.title === "Wedding Ceremomy" && item.message.trim().startsWith("You be invited")) {
    return {
      ...item,
      title: "Wedding Ceremony",
      message: "You are warmly invited to the wedding ceremony on 30 November 2026 at 1:00 PM at Mulanje Mission CCAP Church.",
      eventDate: "2026-11-30T00:00:00.000Z",
    };
  }
  if (item.title === "Mvano" && item.message.trim().startsWith("Come and participate as we inaugurate our mothers and sister")) {
    return {
      ...item,
      message: "You are warmly invited to the Mvano ceremony on 29 November 2026 at 7:00 AM at Mulanje Youth Centre. All are welcome.",
      eventDate: "2026-11-29T00:00:00.000Z",
    };
  }
  if (item.title === "Synod Historical Tour, 23 October" && item.message.startsWith("As part of the 150th anniversary")) {
    return {
      ...item,
      title: "Synod Historical Tour",
      message: "The Synod's 150th-anniversary historical tour was scheduled for 23 October 2026 and has passed. Please contact the parish office for information about future anniversary activities.",
      eventDate: "2026-10-23T00:00:00.000Z",
    };
  }
  return item;
}

function announcementGroup(item: Announcement, today: string, now: number): number {
  if (item.expiresAt && new Date(item.expiresAt).getTime() <= now) return 2;
  if (item.eventDate) return item.eventDate.slice(0, 10) >= today ? 0 : 2;
  return 1;
}

export default function Updates() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [expandedItems, setExpandedItems] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    fetch(apiUrl("/api/public/announcements/archive"))
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("announcements")))
      .then((data: { items: Announcement[] }) => {
        const today = new Date().toISOString().slice(0, 10);
        const now = Date.now();
        const items = data.items.map(displayAnnouncement);
        items.sort((a, b) => {
          const aGroup = announcementGroup(a, today, now);
          const bGroup = announcementGroup(b, today, now);
          if (aGroup !== bGroup) return aGroup - bGroup;

          const aDate = Date.parse(a.eventDate || a.expiresAt || a.publishedAt);
          const bDate = Date.parse(b.eventDate || b.expiresAt || b.publishedAt);
          return aGroup === 0 ? aDate - bDate : bDate - aDate;
        });
        setItems(items);
      })
      .catch(() => undefined);
  }, []);
  useEffect(() => {
    if (!window.location.hash) return;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ block: "start" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [items]);

  const today = new Date().toISOString().slice(0, 10);
  const now = Date.now();
  const currentItems = items.filter((item) => announcementGroup(item, today, now) !== 2);
  const archivedItems = items.filter((item) => announcementGroup(item, today, now) === 2);

  function renderAnnouncement(item: Announcement) {
    const hasImage = Boolean(item.mediaUrl) && item.mediaType !== "video";
    const canExpand = item.message.trim().length > 140;
    const isExpanded = expandedItems.has(item.id);
    const isArchived = announcementGroup(item, today, now) === 2;
    const displayDate = item.eventDate || (isArchived ? item.expiresAt : null) || item.publishedAt;
    const dateText = new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(displayDate));

    return (
      <article
        id={`announcement-${item.id}`}
        key={item.id}
        className="flex h-full min-w-0 flex-col overflow-hidden rounded-lg border border-orange-100 bg-white shadow-sm"
      >
        {hasImage ? (
          <MediaImage className="aspect-video w-full bg-orange-50 object-cover" src={item.mediaUrl} alt="" sizes="(max-width: 640px) 100vw, 33vw" />
        ) : item.mediaUrl && item.mediaType === "video" ? (
          <video className="aspect-video w-full object-cover" controls preload="none" src={item.mediaUrl} />
        ) : (
          <div className="flex aspect-video items-center justify-center bg-gradient-to-br from-orange-50 via-amber-50 to-orange-100 text-orange-800" aria-hidden="true">
            <CalendarDays className="size-10" />
          </div>
        )}
        <div className="flex flex-1 flex-col p-5">
          <p className="text-sm text-orange-700">
            {item.eventDate ? `Event date: ${dateText}` : isArchived && item.expiresAt ? `Expired: ${dateText}` : `Published: ${dateText}`}
          </p>
          <h2 className="mt-1 text-lg font-semibold leading-snug text-slate-900">{item.title}</h2>
          {item.message ? (
            <p className={`mt-1.5 whitespace-pre-wrap text-sm leading-snug text-slate-700 ${canExpand && !isExpanded ? "line-clamp-3" : ""}`}>
              {item.message}
            </p>
          ) : null}
          {canExpand || item.linkUrl ? (
            <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 pt-3">
              {canExpand ? (
                <button
                  type="button"
                  onClick={() => setExpandedItems((current) => {
                    const next = new Set(current);
                    if (next.has(item.id)) next.delete(item.id);
                    else next.add(item.id);
                    return next;
                  })}
                  className="text-sm font-semibold text-orange-700 hover:text-orange-900"
                >
                  {isExpanded ? "Show less" : "Read more"}
                </button>
              ) : null}
              {item.linkUrl ? (
                <a
                  className="inline-flex items-center rounded-md border border-orange-700 px-3 py-1.5 text-sm font-semibold text-orange-800 hover:bg-orange-50"
                  href={item.linkUrl}
                >
                  {item.linkLabel || "Learn more"}
                </a>
              ) : null}
            </div>
          ) : null}
        </div>
      </article>
    );
  }

  return (
    <div>
      <PageHeader
        title="Announcements"
        subtitle="Parish notices and news"
        imageUrl=""
        className="text-center [&_h1]:mx-auto [&_p]:mx-auto"
      />
      <section className="bg-white py-14" aria-labelledby="parish-announcements-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 text-center">
            <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">LATEST</p>
            <h2 id="parish-announcements-heading" className="text-3xl font-semibold text-slate-900">Parish announcements</h2>
          </div>
          {currentItems.length === 0 ? (
            <p className="text-center text-slate-600">There are no current announcements at the moment.</p>
          ) : (
            <div className="mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {currentItems.map(renderAnnouncement)}
            </div>
          )}
          {archivedItems.length ? (
            <details className="mt-12 border-t border-orange-100 pt-6">
              <summary className="cursor-pointer text-lg font-semibold text-slate-800">
                Past announcements ({archivedItems.length})
              </summary>
              <div className="mt-6 grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {archivedItems.map(renderAnnouncement)}
              </div>
            </details>
          ) : null}
        </div>
      </section>
    </div>
  );
}