import { useEffect, useMemo, useState } from "react";
import { Calendar, Clock, Download, HardDrive, Play, User } from "lucide-react";
import { useSearchParams } from "react-router";
import PageHeader from "../components/PageHeader";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";
import { FEATURED_SERMON_AUDIO } from "../data/featuredSermon";
import {
  getSermonAudioPage,
  SERMON_AUDIO_PAGE_SIZE,
} from "../lib/sermonAudioVirtual";
import { apiUrl } from "@/lib/apiBase";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";

type ApiSermon = {
  id: string;
  title: string;
  preacher: string;
  dateLabel: string;
  series: string;
  description: string;
  postedBy: string;
  audioUrl: string;
  mediaType: "audio" | "video";
  videoKind: "" | "short" | "full";
  videoSourceUrl: string;
  video480pUrl: string;
  video720pUrl: string;
  video1080pUrl: string;
  fileSizeLabel: string;
  durationLabel: string;
};

type ApiList = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  items: ApiSermon[];
};

function mediaUrl(value: string) {
  if (!value) return value;
  try {
    const parsed = new URL(value, window.location.origin);
    if (parsed.pathname.startsWith("/media/")) return apiUrl(`${parsed.pathname}${parsed.search}`);
  } catch {
    return value;
  }
  return value;
}

export default function Sermons() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedPage = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);

  const [apiList, setApiList] = useState<ApiList | null>(null);
  const [apiError, setApiError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setApiError(false);
      try {
        const r = await fetch(
          apiUrl(`/api/public/sermons?page=${requestedPage}&limit=${SERMON_AUDIO_PAGE_SIZE}`),
        );
        if (!r.ok) throw new Error("bad");
        const data = (await r.json()) as ApiList;
        if (!cancelled) setApiList(data);
      } catch {
        if (!cancelled) {
          setApiList(null);
          setApiError(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [requestedPage]);

  const useApi = apiList && apiList.total > 0;
  const demoArchive = useMemo(() => getSermonAudioPage(requestedPage), [requestedPage]);

  const featuredFromApi =
    useApi && requestedPage === 1 && apiList!.items.length > 0 ? apiList!.items[0] : null;

  const archive = useApi
    ? {
        page: apiList!.page,
        totalPages: apiList!.totalPages,
        totalItems: apiList!.total,
        items: apiList!.items.map((r) => ({
          id: r.id,
          title: r.title,
          preacher: r.preacher,
          dateLabel: r.dateLabel,
          series: r.series,
          description: r.description,
          postedBy: r.postedBy,
          audioUrl: mediaUrl(r.audioUrl),
          mediaType: r.mediaType,
          videoKind: r.videoKind,
          videoSourceUrl: mediaUrl(r.videoSourceUrl),
          video480pUrl: mediaUrl(r.video480pUrl),
          video720pUrl: mediaUrl(r.video720pUrl),
          video1080pUrl: mediaUrl(r.video1080pUrl),
          fileSizeLabel: r.fileSizeLabel,
          durationLabel: r.durationLabel,
        })),
      }
    : {
        page: demoArchive.page,
        totalPages: demoArchive.totalPages,
        totalItems: demoArchive.totalItems,
        items: demoArchive.items.map((item) => ({
          ...item,
          postedBy: "Parish archive",
          mediaType: "audio" as const,
          videoKind: "" as const,
          videoSourceUrl: "",
          video480pUrl: "",
          video720pUrl: "",
          video1080pUrl: "",
        })),
      };

  const featuredBlock = featuredFromApi
    ? {
        id: featuredFromApi.id,
        title: featuredFromApi.title,
        preacher: featuredFromApi.preacher,
        dateLabel: featuredFromApi.dateLabel,
        date: featuredFromApi.dateLabel,
        series: featuredFromApi.series,
        description: featuredFromApi.description,
        postedBy: featuredFromApi.postedBy,
        audioUrl: mediaUrl(featuredFromApi.audioUrl),
        mediaType: featuredFromApi.mediaType,
        videoKind: featuredFromApi.videoKind,
        videoSourceUrl: mediaUrl(featuredFromApi.videoSourceUrl),
        video480pUrl: mediaUrl(featuredFromApi.video480pUrl),
        video720pUrl: mediaUrl(featuredFromApi.video720pUrl),
        video1080pUrl: mediaUrl(featuredFromApi.video1080pUrl),
        fileSizeLabel: featuredFromApi.fileSizeLabel,
        durationLabel: featuredFromApi.durationLabel,
      }
    : FEATURED_SERMON_AUDIO;

  const listRows =
    useApi && requestedPage === 1 && featuredFromApi ? archive.items.slice(1) : archive.items;

  const setPage = (p: number) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("page", String(p));
      return next;
    });
  };

  const pageSize = useApi ? SERMON_AUDIO_PAGE_SIZE : SERMON_AUDIO_PAGE_SIZE;
  const start = (archive.page - 1) * pageSize + 1;
  const end = Math.min(archive.totalItems, (archive.page - 1) * pageSize + archive.items.length);

  return (
    <div>
      <PageHeader
        title="Sermons & audio"
        subtitle="Listen to sermons and worship recordings from Mulanje CCAP."
        imageUrl={PAGE_HEADER_IMAGES.sermons}
      />

      {apiError ? <p role="status" className="mx-auto max-w-7xl px-4 pt-6 text-sm text-slate-600 sm:px-6 lg:px-8">The sermon list is temporarily unavailable. Sample recordings are shown instead.</p> : null}

      <section className="bg-white py-12">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-orange-200/80 bg-gradient-to-br from-orange-50 via-white to-amber-50 p-4 sm:p-5 shadow-sm ring-1 ring-orange-100/60">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <Badge className="bg-orange-600 hover:bg-orange-600 text-white border-0">Featured</Badge>
              <Badge variant="outline" className="border-amber-300 text-amber-900 bg-amber-50/80">
                {featuredBlock.series}
              </Badge>
            </div>
            <h2 className="text-2xl font-semibold text-slate-900 mb-2">{featuredBlock.title}</h2>
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-slate-700 text-sm mb-3">
              <span className="inline-flex items-center gap-2">
                <User size={16} className="text-orange-600" aria-hidden />
                {featuredBlock.preacher}
              </span>
              <span className="inline-flex items-center gap-2">
                <Calendar size={16} className="text-orange-600" aria-hidden />
                {featuredBlock.date}
              </span>
              <span className="inline-flex items-center gap-2">
                <Clock size={16} className="text-orange-600" aria-hidden />
                {featuredBlock.durationLabel}
              </span>
              <span className="inline-flex items-center gap-2">
                <HardDrive size={16} className="text-orange-600" aria-hidden />
                {featuredBlock.fileSizeLabel}
              </span>
            </div>
            <p className="text-slate-700 mb-4 leading-relaxed">{featuredBlock.description}</p>
            {"mediaType" in featuredBlock && featuredBlock.mediaType === "video" ? (
              <VideoPlayer sermon={featuredBlock} />
            ) : (
              <AudioPlayer url={featuredBlock.audioUrl} />
            )}
          </div>
        </div>
      </section>

      <section className="bg-slate-50 py-16 border-t border-orange-100/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10 text-center sm:text-left">
            <div>
              <h2 className="text-3xl font-semibold text-slate-900">Audio archive</h2>
              <p className="mt-2 text-slate-600 text-sm max-w-xl">
                {useApi ? "Rows from the secure parish API." : "Demo rows — connect the API for live data."}
              </p>
            </div>
            <p className="text-sm text-slate-600">
              <strong>{archive.totalItems.toLocaleString()}</strong> items · <strong>{archive.totalPages}</strong> pages
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-start">
            {listRows.map((sermon) => {
              const isVideo = "mediaType" in sermon && sermon.mediaType === "video";
              const qualityUrl = isVideo ? (sermon.video720pUrl || sermon.video480pUrl || sermon.video1080pUrl) : sermon.audioUrl;
              return (
              <article
                key={sermon.id}
                className="bg-white rounded-xl border border-slate-200/90 shadow-sm p-4 ring-1 ring-orange-50/50"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 mb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <Badge variant="outline" className="border-orange-200 text-orange-800 bg-orange-50/60">
                        {sermon.series}
                      </Badge>
                      <span className="text-xs text-slate-500">By admin</span>
                    </div>
                    <h3 className="text-xl font-semibold text-slate-900">{sermon.title}</h3>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs text-slate-600">
                    <span className="rounded-md bg-amber-50 px-2 py-1 ring-1 ring-amber-200/70">{sermon.durationLabel}</span>
                    <span className="rounded-md bg-orange-50 px-2 py-1 ring-1 ring-orange-200/70">{sermon.fileSizeLabel}</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-600 mb-3">
                  <span className="inline-flex items-center gap-1.5">
                    <User size={14} className="text-orange-600 shrink-0" aria-hidden />
                    {sermon.preacher}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar size={14} className="text-orange-600 shrink-0" aria-hidden />
                    {sermon.dateLabel}
                  </span>
                </div>
                <p className="text-slate-600 text-sm mb-4 leading-relaxed">{sermon.description}</p>
                {isVideo ? <VideoPlayer sermon={sermon} /> : <AudioPlayer url={sermon.audioUrl} />}
                {qualityUrl ? <a href={qualityUrl} download className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-orange-700 hover:text-orange-900"><Download size={16} aria-hidden /> Download {isVideo ? "video" : "audio"}</a> : null}
              </article>
              );
            })}
          </div>

          {archive.totalPages > 1 ? (
            <div className="mt-12 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-8 border-t border-orange-100">
              <p className="text-sm text-slate-600">
                Page <strong>{archive.page}</strong> of <strong>{archive.totalPages}</strong>
                {archive.totalItems > 0 ? (
                  <>
                    {" "}
                    · items <strong>{start.toLocaleString()}</strong>–<strong>{end.toLocaleString()}</strong> of{" "}
                    <strong>{archive.totalItems.toLocaleString()}</strong>
                  </>
                ) : null}
              </p>
              <div className="flex items-center gap-2 justify-center sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  className="border-orange-300 text-orange-900 hover:bg-orange-50"
                  disabled={archive.page <= 1}
                  onClick={() => setPage(archive.page - 1)}
                >
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="border-orange-300 text-orange-900 hover:bg-orange-50"
                  disabled={archive.page >= archive.totalPages}
                  onClick={() => setPage(archive.page + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <section className="bg-white py-16 border-t border-orange-100/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-semibold text-slate-900 mb-8 text-center">Current series</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="rounded-2xl border border-orange-200/70 bg-gradient-to-br from-orange-50 to-amber-50/50 p-8 shadow-sm">
              <h3 className="text-2xl font-semibold text-slate-900 mb-3">Living Faith</h3>
              <p className="text-slate-700 mb-4 leading-relaxed">
                A sermon series exploring what it means to live out our faith in practical, everyday ways.
              </p>
              <p className="text-sm text-slate-600">6-week series · In progress</p>
            </div>
            <div className="rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50 to-orange-50/40 p-8 shadow-sm">
              <h3 className="text-2xl font-semibold text-slate-900 mb-3">Spiritual Foundations</h3>
              <p className="text-slate-700 mb-4 leading-relaxed">
                Building strong foundations through prayer, worship, and Scripture.
              </p>
              <p className="text-sm text-slate-600">8-week series · In progress</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function VideoPlayer({ sermon }: { sermon: ApiSermon }) {
  const [quality, setQuality] = useState<"480p" | "720p" | "1080p">("1080p");
  const [playbackError, setPlaybackError] = useState(false);
  const [playerOpen, setPlayerOpen] = useState(false);
  const sources = { "480p": sermon.video480pUrl, "720p": sermon.video720pUrl, "1080p": sermon.video1080pUrl };
  const available = (["480p", "720p", "1080p"] as const).filter((item) => sources[item]);
  const selected = sources[quality] || sources[available[0]];
  return <div className="space-y-3">
    <button
      type="button"
      onClick={() => { setPlaybackError(false); setPlayerOpen(true); }}
      aria-label={`Play ${sermon.title}`}
      className="group relative mx-auto flex aspect-video w-full max-w-md items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
    >
      {selected ? <video className="h-full w-full object-contain" muted preload="metadata" playsInline src={selected} /> : null}
      <span className="absolute inset-0 flex items-center justify-center bg-black/20 transition group-hover:bg-black/35">
        <span className="flex size-14 items-center justify-center rounded-full bg-white/95 text-orange-700 shadow-lg transition group-hover:scale-110">
          <Play className="ml-1 size-7 fill-current" aria-hidden />
        </span>
      </span>
    </button>
    {playbackError ? <p className="text-sm text-red-700">This video could not be played. Try another quality or download the file.</p> : null}
    <div className="flex flex-wrap items-center gap-3">
      <label className="text-sm text-slate-700" htmlFor={`quality-${sermon.id}`}>Video quality</label>
      <select id={`quality-${sermon.id}`} value={quality} onChange={(event) => { setQuality(event.target.value as typeof quality); setPlaybackError(false); }} className="rounded-md border border-slate-300 px-3 py-2 text-sm">
        {available.map((item) => <option key={item} value={item}>{item}</option>)}
      </select>
    </div>
    {selected ? <a href={selected} download className="inline-flex items-center gap-2 text-sm font-medium text-orange-700 hover:text-orange-900"><Download size={16} aria-hidden />Download video</a> : null}
    <Dialog open={playerOpen} onOpenChange={setPlayerOpen}>
      <DialogContent className="w-[min(96vw,72rem)] max-w-none gap-3 border-slate-700 bg-slate-950 p-3 text-white sm:p-5">
        <DialogHeader className="pr-8 text-left">
          <DialogTitle className="text-white">{sermon.title}</DialogTitle>
          <DialogDescription className="text-slate-300">{sermon.preacher} · {sermon.dateLabel}</DialogDescription>
        </DialogHeader>
        <div className="flex max-h-[78vh] items-center justify-center overflow-hidden rounded-lg bg-black">
          {playerOpen && selected ? (
            <video
              key={selected}
              className="max-h-[78vh] w-full object-contain"
              controls
              autoPlay
              playsInline
              preload="auto"
              crossOrigin="anonymous"
              onError={() => setPlaybackError(true)}
            >
              <source src={selected} type="video/mp4" />
            </video>
          ) : null}
        </div>
        {playbackError ? <p role="alert" className="text-sm text-red-300">This video could not be played. Try another quality or download the file.</p> : null}
      </DialogContent>
    </Dialog>
  </div>;
}

function AudioPlayer({ url }: { url: string }) {
  const [error, setError] = useState(false);
  return <div className="space-y-2">
    <audio className="w-full rounded-lg border border-slate-200" controls preload="metadata" src={url} onError={() => setError(true)}>
      <source src={url} type="audio/mpeg" />
    </audio>
    {error ? <p className="text-sm text-red-700">This audio file could not be played. Try downloading it instead.</p> : null}
  </div>;
}
