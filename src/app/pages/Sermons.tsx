import { useEffect, useId, useRef, useState } from "react";
import { Calendar, Download, Music2, Pause, Play, User, Volume1, Volume2, VolumeX } from "lucide-react";
import { useSearchParams } from "react-router";
import PageHeader from "../components/PageHeader";
import MediaImage from "../components/MediaImage";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";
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
  sermonNotes: string;
  coverImageUrl: string;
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

const SERMON_AUDIO_PAGE_SIZE = 12;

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

function formatSermonDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const date = match
    ? new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
    : new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date);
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

  const useApi = apiList !== null;
  const featuredFromApi =
    useApi && requestedPage === 1 && apiList.items.length > 0 ? apiList.items[0] : null;

  const archive = {
    page: apiList?.page ?? requestedPage,
    totalPages: apiList?.totalPages ?? 1,
    totalItems: apiList?.total ?? 0,
    items: (apiList?.items ?? []).map((r) => ({
      id: r.id,
      title: r.title,
      preacher: r.preacher,
      dateLabel: r.dateLabel,
      series: r.series,
      description: r.description,
      sermonNotes: r.sermonNotes,
      coverImageUrl: mediaUrl(r.coverImageUrl),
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
  };
  const showArchive = apiList !== null && (apiList.total === 0 || apiList.total > 1);

  const listRows = featuredFromApi ? archive.items.slice(1) : archive.items;

  const setPage = (p: number) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("page", String(p));
      return next;
    });
  };

  const start = (archive.page - 1) * SERMON_AUDIO_PAGE_SIZE + 1;
  const end = Math.min(archive.totalItems, (archive.page - 1) * SERMON_AUDIO_PAGE_SIZE + archive.items.length);

  return (
    <div>
      <PageHeader
        title="Sermons and audio"
        subtitle="Listen to sermons and worship recordings from Mulanje Mission CCAP."
        imageUrl={PAGE_HEADER_IMAGES.sermons}
      />

      {apiError ? <p role="status" className="mx-auto max-w-7xl px-4 pt-6 text-sm text-slate-600 sm:px-6 lg:px-8">The sermon list is temporarily unavailable. Please try again later.</p> : null}

      {featuredFromApi ? <section className="bg-white py-12">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="mb-2 text-center text-base font-semibold uppercase tracking-[0.14em] text-orange-800">LATEST SERMON</p>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <Badge variant="secondary" className="border-0 bg-slate-100 text-slate-700">Featured</Badge>
              {featuredFromApi.series.trim() ? (
                <Badge className="border-0 bg-orange-50 text-orange-800 hover:bg-orange-100">
                  {featuredFromApi.series}
                </Badge>
              ) : null}
            </div>
            <h2 className="text-2xl font-semibold text-slate-900 mb-2">{featuredFromApi.title}</h2>
            {featuredFromApi.coverImageUrl && featuredFromApi.mediaType !== "video" ? <img src={featuredFromApi.coverImageUrl} alt="" className="mb-4 max-h-80 w-full rounded-lg object-cover" /> : null}
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-slate-700 text-sm mb-3">
              <span className="inline-flex items-center gap-2">
                <User size={16} className="text-slate-500" aria-hidden />
                {featuredFromApi.preacher}
              </span>
              <span className="inline-flex items-center gap-2">
                <Calendar size={16} className="text-slate-500" aria-hidden />
                {formatSermonDate(featuredFromApi.dateLabel)}
              </span>
            </div>
            <p className="text-slate-700 mb-4 leading-relaxed">{featuredFromApi.description}</p>
            {featuredFromApi.sermonNotes ? <div className="mb-4 rounded-lg border border-slate-200 bg-white p-4"><h3 className="mb-2 font-semibold text-slate-900">Sermon notes</h3><p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{featuredFromApi.sermonNotes}</p></div> : null}
            {featuredFromApi.mediaType === "video" ? (
              <VideoPlayer sermon={featuredFromApi} />
            ) : (
              <AudioPlayer url={mediaUrl(featuredFromApi.audioUrl)} />
            )}
          </div>
        </div>
      </section> : null}

      {useApi && featuredFromApi && archive.totalItems === 1 ? (
        <p className="mx-auto max-w-7xl px-4 py-8 text-center text-slate-600 sm:px-6 lg:px-8">
          More sermons will be added soon.
        </p>
      ) : null}

      {showArchive ? <section className="border-t border-orange-100/80 bg-[#FFF7ED] pt-16 pb-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10 text-center">
            <p className="mb-2 text-base font-semibold uppercase tracking-[0.14em] text-orange-800">SERMONS</p>
            <h2 className="text-3xl font-semibold text-slate-900">Audio archive</h2>
            <p className="mt-3 text-sm text-slate-600">
              <strong>{archive.totalItems.toLocaleString()}</strong>{" "}
              {archive.totalItems === 1 ? "sermon" : "sermons"}, including the featured one
              {archive.totalPages > 1 ? (
                <> · <strong>{archive.totalPages.toLocaleString()}</strong> pages</>
              ) : null}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {listRows.map((sermon) => {
              const isVideo = "mediaType" in sermon && sermon.mediaType === "video";
              const downloadUrl = isVideo
                ? (sermon.video720pUrl || sermon.video480pUrl || sermon.video1080pUrl)
                : sermon.audioUrl;
              return (
              <article
                key={sermon.id}
                className="flex h-full min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-3"
              >
                {sermon.series.trim() ? (
                  <div className="mb-2">
                    <Badge className="border-0 bg-orange-50 text-orange-800 hover:bg-orange-100">{sermon.series}</Badge>
                  </div>
                ) : null}
                <h3 className="min-h-10 line-clamp-2 text-base font-semibold leading-5 text-slate-900">{sermon.title}</h3>
                <div className="mb-2 flex min-w-0 flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <User size={14} className="text-slate-500 shrink-0" aria-hidden />
                    {sermon.preacher}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar size={14} className="text-slate-500 shrink-0" aria-hidden />
                    {formatSermonDate(sermon.dateLabel)}
                  </span>
                </div>
                <p className="mb-2 min-h-10 line-clamp-2 text-sm leading-5 text-slate-600">{sermon.description}</p>
                {sermon.sermonNotes ? <details className="mb-2 rounded-lg border border-slate-200 p-2"><summary className="cursor-pointer text-xs font-medium text-slate-800">Sermon notes</summary><p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-slate-600">{sermon.sermonNotes}</p></details> : null}
                <div className="mt-auto space-y-3">
                  {isVideo ? <VideoPlayer sermon={sermon} compact /> : <AudioPlayer url={sermon.audioUrl} card />}
                  {downloadUrl ? <a href={downloadUrl} download className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"><Download size={16} aria-hidden /> Download {isVideo ? "video" : "audio"}</a> : null}
                </div>
              </article>
              );
            })}
          </div>

          {useApi && archive.totalItems === 0 ? <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-600">No sermons have been published yet.</p> : null}
          {archive.totalPages > 1 ? (
            <div className="mt-12 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-8 border-t border-slate-200">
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
                  className="border-slate-300 text-slate-700 hover:bg-slate-100"
                  disabled={archive.page <= 1}
                  onClick={() => setPage(archive.page - 1)}
                >
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="border-slate-300 text-slate-700 hover:bg-slate-100"
                  disabled={archive.page >= archive.totalPages}
                  onClick={() => setPage(archive.page + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </section> : null}

      {!useApi && !apiError ? (
        <p role="status" className="mx-auto max-w-7xl px-4 py-8 text-center text-slate-600 sm:px-6 lg:px-8">
          Sermons are loading.
        </p>
      ) : null}

    </div>
  );
}

function VideoPlayer({ sermon, compact = false }: { sermon: ApiSermon; compact?: boolean }) {
  const [quality, setQuality] = useState<"480p" | "720p" | "1080p">("1080p");
  const [volume, setVolume] = useState(1);
  const [playbackError, setPlaybackError] = useState(false);
  const [playerOpen, setPlayerOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const sources = { "480p": sermon.video480pUrl, "720p": sermon.video720pUrl, "1080p": sermon.video1080pUrl };
  const available = (["480p", "720p", "1080p"] as const).filter((item) => sources[item]);
  const selected = sources[quality] || sources[available[0]];
  const thumbnailVideo = sources["480p"] || sources["720p"] || sources["1080p"] || selected;
  return <div className="space-y-3">
    {compact ? (
      <button
        type="button"
        onClick={() => { setPlaybackError(false); setPlayerOpen(true); }}
        aria-label={`Play ${sermon.title}`}
        className="group relative block w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
      >
        {selected ? (
          sermon.coverImageUrl
            ? <img className="aspect-[2/1] w-full object-cover" src={sermon.coverImageUrl} alt="" />
            : <VideoThumbnail src={thumbnailVideo} title={sermon.title} className="aspect-[2/1] w-full" />
        ) : <span className="flex aspect-[2/1] items-center justify-center text-sm text-white">Video unavailable.</span>}
        <span className="absolute inset-0 flex items-center justify-center bg-black/20 transition group-hover:bg-black/35">
          <span className="flex size-11 items-center justify-center rounded-full bg-white/95 text-orange-700 shadow-lg transition group-hover:scale-110">
            <Play className="ml-1 size-5 fill-current" aria-hidden />
          </span>
        </span>
      </button>
    ) : (
      <button
        type="button"
        onClick={() => { setPlaybackError(false); setPlayerOpen(true); }}
        aria-label={`Play ${sermon.title}`}
        className="group relative mx-auto flex aspect-video w-full max-w-md items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
      >
        {selected ? (
          sermon.coverImageUrl
            ? <img className="h-full w-full object-cover" src={sermon.coverImageUrl} alt="" />
            : <VideoThumbnail src={thumbnailVideo} title={sermon.title} className="h-full w-full" />
        ) : null}
        <span className="absolute inset-0 flex items-center justify-center bg-black/20 transition group-hover:bg-black/35">
          <span className="flex size-14 items-center justify-center rounded-full bg-white/95 text-orange-700 shadow-lg transition group-hover:scale-110">
            <Play className="ml-1 size-7 fill-current" aria-hidden />
          </span>
        </span>
      </button>
    )}
    {playbackError ? <p className="text-sm text-red-700">This video could not be played. Try another quality or download the file.</p> : null}
    {!compact ? (
      <>
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-sm text-slate-700" htmlFor={`quality-${sermon.id}`}>Video quality</label>
          <select id={`quality-${sermon.id}`} value={quality} onChange={(event) => { setQuality(event.target.value as typeof quality); setPlaybackError(false); }} className="rounded-md border border-slate-300 px-3 py-2 text-sm">
            {available.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </div>
        {selected ? <a href={selected} download className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"><Download size={16} aria-hidden />Download video</a> : null}
      </>
    ) : null}
    <Dialog open={playerOpen} onOpenChange={setPlayerOpen}>
      <DialogContent className="w-[min(96vw,72rem)] max-w-none gap-3 border-slate-700 bg-slate-950 p-3 text-white sm:p-5">
        <DialogHeader className="pr-8 text-left">
          <DialogTitle className="text-white">{sermon.title}</DialogTitle>
          <DialogDescription className="text-slate-300">{sermon.preacher} · {formatSermonDate(sermon.dateLabel)}</DialogDescription>
        </DialogHeader>
        <div className="flex max-h-[78vh] items-center justify-center overflow-hidden rounded-lg bg-black">
          {playerOpen && selected ? (
            <video
              ref={videoRef}
              key={selected}
              className="max-h-[78vh] w-full object-contain"
              controls
              autoPlay
              playsInline
              preload="metadata"
              crossOrigin="anonymous"
              poster={sermon.coverImageUrl || PAGE_HEADER_IMAGES.sermons}
              onLoadedMetadata={(event) => { event.currentTarget.volume = volume; }}
              onVolumeChange={(event) => setVolume(event.currentTarget.volume)}
              onError={() => setPlaybackError(true)}
            >
              <source src={selected} type="video/mp4" />
            </video>
          ) : null}
        </div>
        {playbackError ? <p role="alert" className="text-sm text-red-300">This video could not be played. Try another quality or download the file.</p> : null}
        <div className="flex flex-wrap items-center justify-between gap-4">
          {compact ? (
            <div className="flex items-center gap-3">
              <label className="text-sm text-slate-300" htmlFor={`quality-${sermon.id}`}>Quality</label>
              <select id={`quality-${sermon.id}`} value={quality} onChange={(event) => { setQuality(event.target.value as typeof quality); setPlaybackError(false); }} className="rounded-md border border-slate-600 bg-slate-900 px-3 py-2 text-sm text-white">
                {available.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </div>
          ) : null}
          <div className="flex items-center gap-3">
            <Volume2 size={18} className="text-slate-300" aria-hidden />
            <label className="text-sm text-slate-300" htmlFor={`volume-${sermon.id}`}>Volume</label>
            <input
              id={`volume-${sermon.id}`}
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={(event) => {
                const nextVolume = Number(event.target.value);
                setVolume(nextVolume);
                if (videoRef.current) videoRef.current.volume = nextVolume;
              }}
              className="w-32 accent-slate-400"
            />
            <span className="w-10 text-right text-sm text-slate-300">{Math.round(volume * 100)}%</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  </div>;
}

function VideoThumbnail({ src, title, className }: { src: string; title: string; className: string }) {
  const [frame, setFrame] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const captureFrame = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;
    try {
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext("2d");
      if (!context) {
        setFailed(true);
        return;
      }
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      setFrame(canvas.toDataURL("image/jpeg", 0.82));
    } catch {
      setFailed(true);
    }
  };

  return (
    <div className={`relative overflow-hidden bg-slate-200 ${className}`}>
      {frame ? (
        <img src={frame} alt="" className="absolute inset-0 size-full object-cover" />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 px-3 text-center text-slate-600">
          <Play size={24} className="fill-current" aria-hidden />
          {failed ? <span className="text-xs">Video preview unavailable</span> : <span className="line-clamp-2 text-xs">{title}</span>}
        </div>
      )}
      <video
        ref={videoRef}
        className="absolute inset-0 size-full opacity-0"
        crossOrigin="anonymous"
        muted
        playsInline
        preload="metadata"
        src={src}
        onLoadedMetadata={(event) => {
          const video = event.currentTarget;
          if (!Number.isFinite(video.duration) || video.duration <= 0.25) {
            captureFrame();
            return;
          }
          video.currentTime = Math.min(1, video.duration / 10);
        }}
        onLoadedData={(event) => {
          if (!Number.isFinite(event.currentTarget.duration) || event.currentTarget.duration <= 0.25) captureFrame();
        }}
        onSeeked={captureFrame}
        onError={() => setFailed(true)}
      />
    </div>
  );
}

function formatAudioTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60);
  return hours
    ? `${hours}:${String(minutes % 60).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`
    : `${minutes}:${String(remainder).padStart(2, "0")}`;
}

function AudioPlayer({ url, card = false }: { url: string; card?: boolean }) {
  const [error, setError] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [lastAudibleVolume, setLastAudibleVolume] = useState(1);
  const [volumeOpen, setVolumeOpen] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const playerId = useId();

  const togglePlayback = () => {
    const player = audioRef.current;
    if (!player) return;
    if (player.paused) {
      player.play().catch(() => setError(true));
    } else {
      player.pause();
    }
  };
  const changeVolume = (nextVolume: number) => {
    setVolume(nextVolume);
    if (nextVolume > 0) setLastAudibleVolume(nextVolume);
    if (audioRef.current) audioRef.current.volume = nextVolume;
  };
  return <div className="w-full max-w-full min-w-0 space-y-2">
    <div className={card
      ? "relative flex aspect-[9/4] w-full max-w-full min-w-0 items-center rounded-lg bg-slate-100 p-2"
      : "w-full max-w-full min-w-0 rounded-lg bg-slate-100 p-2"
    }>
      {card ? <Music2 size={18} className="pointer-events-none absolute left-2 top-2 text-slate-400" aria-hidden /> : null}
      <div className="flex w-full max-w-full min-w-0 items-center gap-1.5">
        <button
          type="button"
          onClick={togglePlayback}
          aria-label={playing ? "Pause audio" : "Play audio"}
          className="flex size-7 shrink-0 items-center justify-center rounded-full bg-orange-600 text-white hover:bg-orange-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
        >
          {playing ? <Pause size={14} aria-hidden /> : <Play size={14} className="ml-0.5 fill-current" aria-hidden />}
        </button>
        <span className="w-8 shrink-0 text-right text-[11px] tabular-nums text-slate-600">{formatAudioTime(currentTime)}</span>
        <label className="sr-only" htmlFor={`audio-seek-${playerId}`}>Seek audio</label>
        <input
          id={`audio-seek-${playerId}`}
          type="range"
          min="0"
          max={duration || 1}
          value={duration ? Math.min(currentTime, duration) : 0}
          disabled={!duration}
          onChange={(event) => {
            const nextTime = Number(event.target.value);
            setCurrentTime(nextTime);
            if (audioRef.current) audioRef.current.currentTime = nextTime;
          }}
          className="h-4 min-w-0 flex-1 accent-slate-500 disabled:opacity-50"
        />
        <span className="w-8 shrink-0 text-[11px] tabular-nums text-slate-600">{formatAudioTime(duration)}</span>
        <div
          className="relative flex shrink-0 items-center"
          onBlur={(event) => {
            const nextTarget = event.relatedTarget;
            if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) setVolumeOpen(false);
          }}
        >
          <button
            type="button"
            onClick={() => setVolumeOpen((open) => !open)}
            aria-label="Adjust volume"
            aria-expanded={volumeOpen}
            aria-controls={`audio-volume-${playerId}`}
            className="flex size-6 shrink-0 items-center justify-center text-slate-600 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-500"
          >
            {volume === 0 ? <VolumeX size={16} aria-hidden /> : volume < 0.5 ? <Volume1 size={16} aria-hidden /> : <Volume2 size={16} aria-hidden />}
          </button>
          {volumeOpen ? (
            <div id={`audio-volume-${playerId}`} className="absolute bottom-full right-0 z-20 mb-2 flex h-32 w-10 items-center justify-center rounded-md border border-slate-200 bg-white p-2 shadow-md">
              <label className="sr-only" htmlFor={`audio-volume-slider-${playerId}`}>Audio volume</label>
              <input
                id={`audio-volume-slider-${playerId}`}
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={volume}
                aria-orientation="vertical"
                onChange={(event) => changeVolume(Number(event.target.value))}
                className="h-24 w-4 accent-slate-500"
                style={{ writingMode: "vertical-lr", direction: "rtl" }}
              />
            </div>
          ) : null}
        </div>
      </div>
      <audio
        ref={audioRef}
        className="sr-only"
        aria-hidden="true"
        tabIndex={-1}
        preload="metadata"
        src={url}
        onLoadedMetadata={(event) => {
          event.currentTarget.volume = volume;
          if (Number.isFinite(event.currentTarget.duration)) setDuration(event.currentTarget.duration);
        }}
        onDurationChange={(event) => {
          if (Number.isFinite(event.currentTarget.duration)) setDuration(event.currentTarget.duration);
        }}
        onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => { setPlaying(false); setCurrentTime(duration); }}
        onError={() => setError(true)}
      />
    </div>
    {error ? <p className="text-sm text-red-700">This audio file could not be played. Try downloading it instead.</p> : null}
  </div>;
}
