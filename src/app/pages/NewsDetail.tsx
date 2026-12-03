import { createElement, useEffect, useState, type ReactNode } from "react";
import { Link, Navigate, useLocation, useParams } from "react-router";
import { ArrowLeft, ArrowRight, CalendarDays, Facebook, MessageCircle, Music2, UsersRound } from "lucide-react";
import PageHeader from "../components/PageHeader";
import MediaImage from "../components/MediaImage";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";
import { formatLeaderName } from "../data/leadership";
import { apiUrl } from "@/lib/apiBase";
import { useSiteSettings } from "../site";

type InlineMedia = { id?: string; url: string; mediaType: "image" | "video" | "audio"; caption: string; afterParagraph?: number; posterUrl?: string };
type NewsItem = { title: string; authorName: string; authorRole: string; authorImageUrl: string; content: string; imageUrl: string; imageAlt: string; mediaType: "" | "image" | "video"; mediaUrl: string; inlineMedia: string; tags: string; serviceTitle: string; serviceDate: string; serviceWhatToBring: string; serviceLocation: string; publishedAt: string };
type DiscoveryStory = { id: string; title: string; slug: string; publishedAt: string; imageUrl: string; mediaType: "" | "image" | "video"; mediaUrl: string };
type NewsDiscovery = { relatedMinistryTag: string | null; relatedItems: DiscoveryStory[]; previousItem: DiscoveryStory | null; nextItem: DiscoveryStory | null };
const ministryDetails = {
  worship: { name: "Worship Ministry", description: "Choir, music, and liturgy at Mulanje Mission CCAP", href: "/ministries/worship", icon: Music2 },
  youth: { name: "Youth Ministry", description: "Bible study, fellowship, and service through Christian Youth Fellowship groups.", href: "/ministries/youth", icon: UsersRound },
} as const;
function parseMedia(value: string): InlineMedia[] { try { const parsed = JSON.parse(value) as unknown; return Array.isArray(parsed) ? parsed as InlineMedia[] : []; } catch { return []; } }
function visibleCaption(caption: string): string { return /\.[a-z0-9]{2,5}$/i.test(caption.trim()) ? "" : caption.trim(); }
function parseTags(value: string): string[] {
  try {
    const parsed = JSON.parse(value) as unknown;
    if (Array.isArray(parsed)) return parsed.filter((tag): tag is string => typeof tag === "string").map((tag) => tag.trim().toLowerCase());
  } catch {
    return value.split(",").map((tag) => tag.trim().toLowerCase()).filter(Boolean);
  }
  return [];
}
function daysUntilConfirmedDate(value: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const eventDate = new Date(year, month - 1, day);
  if (eventDate.getFullYear() !== year || eventDate.getMonth() !== month - 1 || eventDate.getDate() !== day) return null;
  const today = new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((eventDate.getTime() - todayStart.getTime()) / 86_400_000);
}

export default function NewsDetail() {
  const site = useSiteSettings();
  const { slug, programmeSlug } = useParams();
  const location = useLocation();
  const isProgrammeNews = Boolean(programmeSlug);
  const programmePath = `/programmes/${programmeSlug}`;
  const [item, setItem] = useState<NewsItem | null>(null);
  const [missing, setMissing] = useState(false);
  const [discovery, setDiscovery] = useState<NewsDiscovery | null>(null);
  const [discoveryError, setDiscoveryError] = useState(false);
  useEffect(() => {
    if (!slug) return;
    setItem(null);
    setMissing(false);
    const endpoint = isProgrammeNews ? `/api/public/programme-news/${programmeSlug}/${slug}` : `/api/public/news/${slug}`;
    fetch(apiUrl(endpoint))
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("news")))
      .then((data: NewsItem) => setItem(data))
      .catch(() => setMissing(true));
  }, [isProgrammeNews, slug]);
  useEffect(() => {
    if (!slug || isProgrammeNews) {
      setDiscovery(null);
      setDiscoveryError(false);
      return;
    }
    const controller = new AbortController();
    setDiscovery(null);
    setDiscoveryError(false);
    fetch(apiUrl(`/api/public/news/${slug}/discovery`), { signal: controller.signal })
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("News recommendations and navigation could not be loaded")))
      .then((data: NewsDiscovery) => setDiscovery(data))
      .catch(() => {
        if (!controller.signal.aborted) setDiscoveryError(true);
      });
    return () => controller.abort();
  }, [isProgrammeNews, slug]);
  if (missing) return <Navigate to={isProgrammeNews ? `/programmes/${programmeSlug}` : "/news"} replace />;
  if (!item) return <div className="min-h-[40vh] flex items-center justify-center text-slate-600">Loading news...</div>;
  const coverUrl = item.mediaUrl || item.imageUrl;
  const ministryTag = parseTags(item.tags).find((tag) => tag in ministryDetails);
  const ministry = ministryTag === "worship" || ministryTag === "youth" ? ministryDetails[ministryTag] : null;
  const serviceCountdown = daysUntilConfirmedDate(item.serviceDate);
  const currentUrl = window.location.href;
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(`${item.title} ${currentUrl}`)}`;
  const facebookShareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(currentUrl)}`;
  const inlineMedia = parseMedia(item.inlineMedia);
  const hasServiceDetails = Boolean(item.serviceTitle || item.serviceDate || item.serviceWhatToBring || item.serviceLocation);
  const serviceDetails = hasServiceDetails ? <aside className="my-8 rounded-xl border border-orange-200 bg-orange-50 p-6 text-base leading-7 text-slate-800">
    <h2 className="flex items-center gap-2 text-xl font-semibold text-slate-900"><CalendarDays className="size-5 text-orange-700" aria-hidden />{item.serviceTitle || "Service details"}</h2>
    <dl className="mt-4 space-y-3">
      {item.serviceDate ? <div><dt className="font-semibold text-slate-900">Date</dt><dd>{item.serviceDate}</dd></div> : null}
      {item.serviceWhatToBring ? <div><dt className="font-semibold text-slate-900">What to bring / how to participate</dt><dd className="whitespace-pre-wrap">{item.serviceWhatToBring}</dd></div> : null}
      {item.serviceLocation ? <div><dt className="font-semibold text-slate-900">Where</dt><dd>{item.serviceLocation}</dd></div> : null}
    </dl>
    {serviceCountdown !== null && serviceCountdown >= 0 ? <p className="mt-4 rounded-md bg-orange-100 px-4 py-2 font-semibold text-orange-900">{serviceCountdown === 0 ? `${item.serviceTitle || "This service"} is today` : `${serviceCountdown} ${serviceCountdown === 1 ? "day" : "days"} until ${item.serviceTitle || "this service"}`}</p> : null}
  </aside> : null;
  const mediaById = new Map(inlineMedia.filter((media) => media.id).map((media) => [media.id, media]));
  const mediaForPosition = (position: number) => inlineMedia.filter((media) => (media.afterParagraph ?? 0) === position);
  const renderMedia = (media: InlineMedia) => {
    const caption = visibleCaption(media.caption);
    return (
      <figure key={media.url}>
        {media.mediaType === "video"
          ? <video src={media.url} poster={media.posterUrl} controls preload="none" className="w-full" />
          : media.mediaType === "audio"
            ? <audio src={media.url} controls preload="none" className="w-full" />
            : <MediaImage src={media.url} alt={caption} sizes="(max-width: 768px) 100vw, 768px" className="w-full" onError={(event) => { event.currentTarget.style.display = "none"; }} />}
        {caption ? <figcaption className="mt-2 text-sm text-slate-500">{caption}</figcaption> : null}
      </figure>
    );
  };
  const renderContent = () => {
    if (/<(?:p|h[2-4]|strong|b|em|i|u|ul|ol|li|a|img|br|blockquote)\b/i.test(item.content)) {
      const parsed = new DOMParser().parseFromString(item.content, "text/html");
      const allowedTags = new Set(["P", "H2", "H3", "H4", "STRONG", "B", "EM", "I", "U", "UL", "OL", "LI", "A", "IMG", "BR", "BLOCKQUOTE"]);
      const renderNode = (node: Node, key: string): ReactNode => {
        if (node.nodeType === Node.TEXT_NODE) {
          const parts = (node.textContent ?? "").split(/(\[\[media:[a-zA-Z0-9-]+\]\])/g);
          return parts.map((part, index) => {
            const marker = /^\[\[media:([a-zA-Z0-9-]+)\]\]$/.exec(part);
            if (!marker) return part;
            const media = mediaById.get(marker[1]);
            return media ? <div key={`${key}-${index}`} className="my-8">{renderMedia(media)}</div> : null;
          });
        }
        if (!(node instanceof HTMLElement)) return null;
        if (["SCRIPT", "STYLE", "IFRAME", "OBJECT", "SVG"].includes(node.tagName)) return null;
        const children = Array.from(node.childNodes).map((child, index) => renderNode(child, `${key}-${index}`));
        if (!allowedTags.has(node.tagName)) return children;
        if (node.tagName === "IMG") {
          const src = node.getAttribute("src") ?? "";
          return /^(https?:|\/)/i.test(src)
            ? <MediaImage key={key} src={src} alt={node.getAttribute("alt") ?? ""} sizes="(max-width: 768px) 100vw, 768px" className="my-6 max-h-[36rem] max-w-full object-contain" />
            : null;
        }
        const props: Record<string, string> = {};
        if (node.tagName === "A") {
          const href = node.getAttribute("href") ?? "";
          if (/^(https?:|mailto:)/i.test(href)) props.href = href;
        }
        return createElement(node.tagName.toLowerCase(), { ...props, key }, ...children);
      };
      return <>
        {Array.from(parsed.body.childNodes).map((node, index) => renderNode(node, `rich-${index}`))}
        {hasServiceDetails ? serviceDetails : null}
      </>;
    }
    const parts = item.content.split(/(\[\[media:[a-zA-Z0-9-]+\]\])/g);
    let detailsInserted = false;
    return parts.flatMap((part, index) => {
      const marker = /^\[\[media:([a-zA-Z0-9-]+)\]\]$/.exec(part);
      if (marker) {
        const media = mediaById.get(marker[1]);
        return media ? [<div key={`${marker[1]}-${index}`} className="my-8">{renderMedia(media)}</div>] : [];
      }
      const paragraphs = part.split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean);
      return paragraphs.flatMap((paragraph, paragraphIndex) => {
        const key = `${index}-${paragraphIndex}-${paragraph.slice(0, 20)}`;
        const paragraphNode = <p key={key} className="whitespace-pre-wrap">{paragraph}</p>;
        if (!detailsInserted && hasServiceDetails) {
          detailsInserted = true;
          return [paragraphNode, <div key={`${key}-service-details`}>{serviceDetails}</div>];
        }
        return [paragraphNode];
      });
    });
  };
  const storyCard = (story: DiscoveryStory) => {
    const imageUrl = story.mediaUrl || story.imageUrl;
    return <Link key={story.id} to={`/news/${story.slug}`} className="group overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <div className="relative aspect-[16/9] bg-stone-900">
        {imageUrl ? story.mediaType === "video" ? <video src={imageUrl} poster={story.imageUrl || undefined} className="h-full w-full object-cover" muted preload="none" /> : <MediaImage src={imageUrl} alt="" sizes="(max-width: 640px) 100vw, 50vw" className="h-full w-full object-cover transition group-hover:scale-105" /> : null}
      </div>
      <div className="p-4">
        <p className="text-xs text-orange-700">{new Date(story.publishedAt).toLocaleDateString()}</p>
        <h3 className="mt-1 font-semibold leading-snug text-slate-900 group-hover:text-orange-700">{story.title}</h3>
      </div>
    </Link>;
  };
  return <div>
    <PageHeader title={item.title} subtitle={`Published by ${site.shortName}`} imageUrl={PAGE_HEADER_IMAGES.about} eyebrow={<Link to={isProgrammeNews ? programmePath : "/news"} className="inline-flex items-center gap-2 text-amber-100 hover:text-white"><ArrowLeft className="size-4" aria-hidden /> {isProgrammeNews ? "Programme page" : "All news"}</Link>} />
    <article className="bg-white py-14">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <p className="mb-6 text-sm text-orange-700">{new Date(item.publishedAt).toLocaleDateString()}</p>
        {coverUrl ? item.mediaType === "video" ? <video src={coverUrl} poster={item.imageUrl || undefined} controls preload="none" className="mb-10 max-h-[36rem] w-full bg-slate-950 object-contain" /> : <MediaImage src={coverUrl} alt={item.imageAlt || item.title} sizes="(max-width: 768px) 100vw, 768px" className="mb-10 max-h-[36rem] w-full object-cover" onError={(event) => { event.currentTarget.style.display = "none"; }} /> : null}
        <section className="mb-8 flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4" aria-label="Article author">
          {item.authorImageUrl ? <MediaImage src={item.authorImageUrl} alt="" sizes="56px" className="size-14 shrink-0 rounded-full object-cover" onError={(event) => { event.currentTarget.style.display = "none"; }} /> : <div aria-hidden className="flex size-14 shrink-0 items-center justify-center rounded-full bg-orange-100 text-lg font-semibold text-orange-800">{(item.authorName || "Parish team").split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("")}</div>}
          <div>
            <p className="font-semibold text-slate-900">{item.authorName ? formatLeaderName(item.authorName, item.authorRole) : "Parish team"}</p>
            {item.authorRole ? <p className="text-sm text-slate-600">{item.authorRole}</p> : null}
            <p className="mt-1 text-xs text-slate-500">Published by {site.shortName}</p>
          </div>
        </section>
        <div className="text-lg leading-8 text-slate-700">
          {renderContent()}
          {mediaForPosition(0).filter((media) => !media.id).length > 0 ? <div className="mt-10 space-y-8 border-t border-slate-200 pt-10">{mediaForPosition(0).filter((media) => !media.id).map(renderMedia)}</div> : null}
        </div>

        {ministry ? <Link to={ministry.href} className="mt-10 flex items-center gap-4 rounded-xl border border-orange-200 bg-orange-50 p-5 transition hover:border-orange-400 hover:bg-orange-100">
          <ministry.icon className="size-8 shrink-0 text-orange-700" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="block text-lg font-semibold text-slate-900">{ministry.name}</span>
            <span className="mt-1 block text-sm text-slate-600">{ministry.description}</span>
          </span>
          <span className="shrink-0 text-sm font-semibold text-orange-800">View Ministry <ArrowRight className="inline size-4" aria-hidden /></span>
        </Link> : null}

        <section className="mt-10 border-t border-slate-200 pt-6" aria-label="Share this story">
          <h2 className="text-lg font-semibold text-slate-900">Share this story</h2>
          <div className="mt-3 flex flex-wrap gap-3">
            <a href={whatsappShareUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-md bg-[#25D366] px-4 py-2 font-medium text-white hover:bg-[#1eae54]">
              <MessageCircle className="size-4" aria-hidden /> WhatsApp
            </a>
            <a href={facebookShareUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-md bg-[#1877F2] px-4 py-2 font-medium text-white hover:bg-[#1266d6]">
              <Facebook className="size-4" aria-hidden /> Facebook
            </a>
          </div>
        </section>

        {discoveryError ? <p role="alert" className="mt-6 text-sm text-red-700">Related stories and news navigation could not be loaded.</p> : null}
        {discovery?.relatedItems.length ? <section className="mt-10 border-t border-slate-200 pt-8">
          <h2 className="text-2xl font-semibold text-slate-900">More from {discovery.relatedMinistryTag === "youth" ? "Youth Ministry" : "Worship Ministry"}</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{discovery.relatedItems.map(storyCard)}</div>
        </section> : null}

        {discovery ? <nav className="mt-10 flex flex-col gap-4 border-t border-slate-200 pt-6 sm:flex-row sm:items-start sm:justify-between" aria-label="Browse news stories">
          {discovery.previousItem ? <Link to={`/news/${discovery.previousItem.slug}`} className="group flex max-w-sm items-start gap-2 text-slate-700 hover:text-orange-700">
            <ArrowLeft className="mt-1 size-4 shrink-0" aria-hidden />
            <span><span className="block text-sm font-medium">Previous story</span><span className="block font-semibold">{discovery.previousItem.title}</span></span>
          </Link> : <span />}
          {discovery.nextItem ? <Link to={`/news/${discovery.nextItem.slug}`} className="group flex max-w-sm items-start gap-2 text-right text-slate-700 hover:text-orange-700 sm:justify-end">
            <span><span className="block text-sm font-medium">Next story</span><span className="block font-semibold">{discovery.nextItem.title}</span></span>
            <ArrowRight className="mt-1 size-4 shrink-0" aria-hidden />
          </Link> : <span />}
        </nav> : null}
      </div>
    </article>
  </div>;
}
