import { useCallback, useMemo, useState } from "react";
import { useEffect } from "react";
import { ChevronRight, FolderOpen, ImageIcon, Play, Video } from "lucide-react";
import { Link, Navigate, useParams, useSearchParams } from "react-router";
import PageHeader from "../components/PageHeader";
import MediaImage from "../components/MediaImage";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";
import { Button } from "../components/ui/button";
import type { GalleryFolder } from "../data/galleryFolders";
import {
  type GalleryFilter,
  type GalleryMediaItem,
  getGalleryFolderPage,
  GALLERY_PAGE_SIZE,
} from "../lib/galleryVirtual";
import { Tabs, TabsList, TabsTrigger } from "../components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import { Badge } from "../components/ui/badge";
import { apiUrl } from "@/lib/apiBase";
import { getYouTubeEmbedUrl } from "../lib/galleryYoutube";

function GalleryRoot({ folders }: { folders: GalleryFolder[] }) {
  return (
    <div>
      <PageHeader
        title="Gallery"
        imageUrl={PAGE_HEADER_IMAGES.gallery}
        subtitle="Browse parish photos and videos by folder."
      />
      <section className="bg-orange-50 pt-16 pb-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10 text-center">
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-orange-700">Photos and videos</p>
            <h2 className="text-3xl font-bold text-slate-900">Parish albums</h2>
          </div>
          {folders.length === 0 ? (
            <p className="text-slate-600">No published gallery folders yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {folders.map((folder) => (
                (() => {
                  const hasContent = folder.imageCount > 0 || folder.videoCount > 0;
                  const cardContent = (
                    <>
                  <div className="aspect-[16/10] bg-slate-200 relative overflow-hidden">
                    {folder.coverUrl ? (
                      <MediaImage
                        src={folder.coverUrl}
                        alt={`${folder.title} at Mulanje Mission`}
                        sizes="(max-width: 768px) 100vw, 25vw"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <FolderOpen className="size-12 text-slate-500" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                  <div className="p-6 flex-1 flex flex-col">
                    <h3 className="text-xl font-semibold text-slate-900 mb-2 group-hover:text-orange-800 transition-colors">
                      {folder.title}
                    </h3>
                    {folder.eventDate ? <p className="mb-2 text-sm font-medium text-orange-800">{new Date(`${folder.eventDate}T00:00:00`).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })}</p> : null}
                    <p className="text-slate-600 text-sm leading-relaxed mb-4 flex-1">{folder.description}</p>
                    {hasContent ? (
                      <>
                        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-700">
                          {folder.imageCount > 0 ? (
                            <span className="inline-flex items-center gap-1.5">
                              <ImageIcon className="size-4 text-orange-700" aria-hidden />
                              {folder.imageCount.toLocaleString()} photos
                            </span>
                          ) : null}
                          {folder.videoCount > 0 ? (
                            <>
                              {folder.imageCount > 0 ? <span aria-hidden="true">·</span> : null}
                              <span className="inline-flex items-center gap-1.5">
                                <Video className="size-4 text-orange-700" aria-hidden />
                                {folder.videoCount.toLocaleString()} videos
                              </span>
                            </>
                          ) : null}
                        </div>
                        <span className="mt-4 inline-flex items-center gap-1 text-orange-700 text-sm font-medium">
                          Open folder
                          <ChevronRight className="size-4 group-hover:translate-x-0.5 transition-transform" aria-hidden />
                        </span>
                      </>
                    ) : null}
                  </div>
                    </>
                  );
                  const cardClassName = "group flex flex-col bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md hover:border-orange-200 transition-all text-left";
                  return hasContent ? (
                    <Link key={folder.slug} to={`/gallery/${folder.slug}`} className={cardClassName}>
                      {cardContent}
                    </Link>
                  ) : (
                    <div key={folder.slug} className={cardClassName}>
                      {cardContent}
                    </div>
                  );
                })()
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function MediaTile({
  item,
  onOpen,
}: {
  item: GalleryMediaItem;
  onOpen: (item: GalleryMediaItem) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
      className="group text-left rounded-xl overflow-hidden border border-slate-200 bg-white shadow-sm hover:shadow-md transition-shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
    >
      <div className="aspect-[4/3] overflow-hidden bg-slate-200 relative">
        {item.thumbUrl ? (
          <MediaImage
            src={item.thumbUrl}
            alt={item.description || item.caption || (item.kind === "video" ? "Gallery video" : "Gallery photo")}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
          />
        ) : (
          <div className="flex h-full items-center justify-center" aria-hidden="true">
            <Video className="size-12 text-slate-500" />
          </div>
        )}
        {item.kind === "video" ? (
          <div className="absolute inset-0 flex items-center justify-center bg-black/25 group-hover:bg-black/35 transition-colors">
            <span className="rounded-full bg-white/95 p-3 shadow-md">
              <Play className="size-8 text-orange-800" fill="currentColor" aria-hidden />
            </span>
          </div>
        ) : null}
      </div>
      <div className="p-3 space-y-2">
        <Badge variant={item.kind === "video" ? "secondary" : "default"}>
          {item.kind === "video" ? "Video" : "Photo"}
        </Badge>
        <p className="text-slate-800 text-xs leading-snug line-clamp-2">{item.caption || item.description}</p>
      </div>
    </button>
  );
}

function GalleryFolderView({ folder }: { folder: GalleryFolder }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filter, setFilter] = useState<GalleryFilter>("all");
  const [lightbox, setLightbox] = useState<GalleryMediaItem | null>(null);

  const requestedPage = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);

  const result = useMemo(
    () => getGalleryFolderPage(folder, filter, requestedPage, GALLERY_PAGE_SIZE),
    [folder, filter, requestedPage],
  );

  const setPage = (p: number) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("page", String(p));
      return next;
    });
  };

  const onFilterChange = (value: string) => {
    setFilter(value as GalleryFilter);
    setSearchParams({ page: "1" });
  };

  const start = (result.page - 1) * GALLERY_PAGE_SIZE + 1;
  const end = Math.min(result.totalItems, (result.page - 1) * GALLERY_PAGE_SIZE + result.items.length);
  const lightboxYouTubeUrl = lightbox?.kind === "video" ? getYouTubeEmbedUrl(lightbox.videoUrl || lightbox.mediaUrl) : null;

  return (
    <div>
      <PageHeader
        title={folder.title}
        imageUrl={folder.coverUrl}
        subtitle={folder.description}
        eyebrow={
          <nav className="text-sm text-amber-100 flex flex-wrap items-center gap-2" aria-label="Breadcrumb">
            <Link to="/gallery" className="hover:text-white underline-offset-2 hover:underline">
              Gallery
            </Link>
            <ChevronRight className="size-4 opacity-70" aria-hidden />
            <span className="text-white/95">{folder.title}</span>
          </nav>
        }
      />

      <section className="bg-white py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <p className="text-slate-600 text-sm max-w-2xl">
              Showing up to {GALLERY_PAGE_SIZE} items per page. This folder holds{" "}
              <strong>{folder.imageCount.toLocaleString()} photo{folder.imageCount === 1 ? "" : "s"}</strong> and{" "}
              <strong>{folder.videoCount.toLocaleString()} video{folder.videoCount === 1 ? "" : "s"}</strong> ({(
                folder.imageCount + folder.videoCount
              ).toLocaleString()}{" "}
              {folder.imageCount + folder.videoCount === 1 ? "item" : "items"} when viewing &quot;All&quot;).
            </p>
            <Button variant="outline" size="sm" asChild>
              <Link to="/gallery">All folders</Link>
            </Button>
          </div>

          <Tabs value={filter} onValueChange={onFilterChange} className="w-full">
            <TabsList className="grid w-full max-w-md grid-cols-3">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="image">Photos</TabsTrigger>
              <TabsTrigger value="video">Videos</TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="mt-8 space-y-8">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
              {result.items.map((item) => (
                <MediaTile key={item.id} item={item} onOpen={setLightbox} />
              ))}
            </div>

            {result.totalPages > 1 ? (
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-4 border-t border-slate-100">
                <p className="text-sm text-slate-600">
                  Page <strong>{result.page}</strong> of <strong>{result.totalPages}</strong>
                  {result.totalItems > 0 ? (
                    <>
                      {" "}
                      · items <strong>{start.toLocaleString()}</strong>–<strong>{end.toLocaleString()}</strong> of{" "}
                      <strong>{result.totalItems.toLocaleString()}</strong>
                    </>
                  ) : null}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={result.page <= 1}
                    onClick={() => setPage(result.page - 1)}
                  >
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={result.page >= result.totalPages}
                    onClick={() => setPage(result.page + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                {result.totalItems.toLocaleString()} item{result.totalItems === 1 ? "" : "s"} in this view.
              </p>
            )}
          </div>
        </div>
      </section>

      <Dialog open={!!lightbox} onOpenChange={(open) => !open && setLightbox(null)}>
        <DialogContent className="sm:max-w-3xl p-0 gap-0 overflow-hidden border-0 bg-slate-950 text-white">
          {lightbox ? (
            <>
              <DialogHeader className="sr-only">
                <DialogTitle>{lightbox.kind === "video" ? "Video" : "Photo"}</DialogTitle>
                <DialogDescription>{lightbox.description || lightbox.caption}</DialogDescription>
              </DialogHeader>
              <div className="relative bg-black">
                {lightbox.kind === "image" ? (
                  <MediaImage src={lightbox.mediaUrl} alt={lightbox.description || lightbox.caption || "Gallery photo"} sizes="100vw" className="w-full max-h-[70vh] object-contain" />
                ) : lightboxYouTubeUrl ? (
                  <iframe
                    className="aspect-video w-full"
                    src={lightboxYouTubeUrl}
                    title={lightbox.description || lightbox.caption || "YouTube gallery video"}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                  />
                ) : (
                  <video
                    className="w-full max-h-[70vh]"
                    controls
                    playsInline
                    poster={lightbox.thumbUrl}
                    preload="none"
                    src={lightbox.videoUrl}
                    aria-label={lightbox.description || lightbox.caption || "Gallery video"}
                  />
                )}
              </div>
              <div className="p-4 sm:p-6 space-y-2 bg-slate-900">
                <Badge variant={lightbox.kind === "video" ? "secondary" : "default"}>
                  {lightbox.kind === "video" ? "Video" : "Photo"}
                </Badge>
                {lightbox.caption ? <p className="text-sm sm:text-base text-slate-100">{lightbox.caption}</p> : null}
                {lightbox.description ? <p className="text-sm text-slate-300">{lightbox.description}</p> : null}
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function Gallery() {
  const { folderSlug } = useParams();
  const [folders, setFolders] = useState<GalleryFolder[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const loadGallery = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const response = await fetch(apiUrl("/api/public/gallery"));
      if (!response.ok) throw new Error("Could not load gallery.");
      const data = await response.json() as { items?: GalleryFolder[] };
      if (!Array.isArray(data.items)) throw new Error("The gallery response was invalid.");
      setFolders(data.items);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadGallery(); }, [loadGallery]);

  if (loading) {
    return <p role="status" className="py-16 text-center text-slate-600">Loading gallery...</p>;
  }

  if (loadError) {
    return (
      <section className="py-16 text-center">
        <p role="alert" className="mb-4 text-slate-700">The gallery is temporarily unavailable.</p>
        <Button type="button" variant="outline" onClick={() => void loadGallery()}>Try again</Button>
      </section>
    );
  }

  if (!folderSlug) {
    return <GalleryRoot folders={folders} />;
  }

  const folder = folders.find((item) => item.slug === folderSlug);
  if (!folder) {
    return <Navigate to="/gallery" replace />;
  }

  return <GalleryFolderView folder={folder} />;
}
