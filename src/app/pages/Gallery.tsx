import { useMemo, useState } from "react";
import { useEffect } from "react";
import { ChevronRight, FolderOpen, ImageIcon, Play, Video } from "lucide-react";
import { Link, Navigate, useParams, useSearchParams } from "react-router";
import PageHeader from "../components/PageHeader";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";
import { GALLERY_FOLDERS, getGalleryFolderBySlug } from "../data/galleryFolders";
import type { GalleryFolder } from "../data/galleryFolders";
import {
  type GalleryFilter,
  type VirtualMediaItem,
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
import { Button } from "../components/ui/button";
import { apiUrl } from "@/lib/apiBase";

function GalleryRoot({ folders = GALLERY_FOLDERS }: { folders?: GalleryFolder[] }) {
  return (
    <div>
      <PageHeader
        title="Gallery"
        imageUrl={PAGE_HEADER_IMAGES.gallery}
        subtitle="Browse parish photos and videos by folder."
      />
      <section className="bg-slate-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-semibold text-slate-900 mb-8">Folders</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {folders.map((folder) => (
              <Link
                key={folder.slug}
                to={`/gallery/${folder.slug}`}
                className="group flex flex-col bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md hover:border-orange-200 transition-all text-left"
              >
                <div className="aspect-[16/10] bg-slate-200 relative overflow-hidden">
                  <img
                    src={folder.coverUrl}
                    alt=""
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    loading="lazy"
                  />
                  <div className="absolute top-3 left-3 bg-white/95 rounded-lg px-2 py-1.5 shadow-sm flex items-center gap-1.5 text-slate-800 text-xs font-medium">
                    <FolderOpen className="size-3.5 text-orange-700" aria-hidden />
                    Folder
                  </div>
                </div>
                <div className="p-6 flex-1 flex flex-col">
                  <h3 className="text-xl font-semibold text-slate-900 mb-2 group-hover:text-orange-800 transition-colors">
                    {folder.title}
                  </h3>
                  <p className="text-slate-600 text-sm leading-relaxed mb-4 flex-1">{folder.description}</p>
                  <div className="flex flex-wrap gap-3 text-sm text-slate-700">
                    <span className="inline-flex items-center gap-1.5">
                      <ImageIcon className="size-4 text-orange-700" aria-hidden />
                      {folder.imageCount.toLocaleString()} photos
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Video className="size-4 text-orange-700" aria-hidden />
                      {folder.videoCount.toLocaleString()} videos
                    </span>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-orange-700 text-sm font-medium">
                    Open folder
                    <ChevronRight className="size-4 group-hover:translate-x-0.5 transition-transform" aria-hidden />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

function MediaTile({
  item,
  onOpen,
}: {
  item: VirtualMediaItem;
  onOpen: (item: VirtualMediaItem) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
      className="group text-left rounded-xl overflow-hidden border border-slate-200 bg-white shadow-sm hover:shadow-md transition-shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
    >
      <div className="aspect-[4/3] overflow-hidden bg-slate-200 relative">
        <img
          src={item.thumbUrl}
          alt=""
          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
          loading="lazy"
        />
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
        <p className="text-slate-800 text-xs leading-snug line-clamp-2">{item.caption}</p>
      </div>
    </button>
  );
}

function GalleryFolderView({ folder }: { folder: GalleryFolder }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filter, setFilter] = useState<GalleryFilter>("all");
  const [lightbox, setLightbox] = useState<VirtualMediaItem | null>(null);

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
              Showing {GALLERY_PAGE_SIZE} items per page. This folder holds{" "}
              <strong>{folder.imageCount.toLocaleString()} photos</strong> and{" "}
              <strong>{folder.videoCount.toLocaleString()} videos</strong> ({(
                folder.imageCount + folder.videoCount
              ).toLocaleString()}{" "}
              items when viewing &quot;All&quot;).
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
                <DialogDescription>{lightbox.caption}</DialogDescription>
              </DialogHeader>
              <div className="relative bg-black">
                {lightbox.kind === "image" ? (
                  <img src={lightbox.thumbUrl} alt="" className="w-full max-h-[70vh] object-contain" />
                ) : (
                  <video
                    className="w-full max-h-[70vh]"
                    controls
                    playsInline
                    poster={lightbox.thumbUrl}
                    src={lightbox.videoUrl}
                  />
                )}
              </div>
              <div className="p-4 sm:p-6 space-y-2 bg-slate-900">
                <Badge variant={lightbox.kind === "video" ? "secondary" : "default"}>
                  {lightbox.kind === "video" ? "Video" : "Photo"}
                </Badge>
                <p className="text-sm sm:text-base text-slate-100">{lightbox.caption}</p>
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
  const [folders, setFolders] = useState<GalleryFolder[]>(GALLERY_FOLDERS);
  useEffect(() => {
    fetch(apiUrl("/api/public/gallery")).then((response) => response.ok ? response.json() : Promise.reject(new Error("gallery"))).then((data: { items: GalleryFolder[] }) => {
      if (data.items.length > 0) setFolders(data.items);
    }).catch(() => undefined);
  }, []);

  if (!folderSlug) {
    return <GalleryRoot folders={folders} />;
  }

  const folder = folders.find((item) => item.slug === folderSlug) ?? getGalleryFolderBySlug(folderSlug);
  if (!folder) {
    return <Navigate to="/gallery" replace />;
  }

  return <GalleryFolderView folder={folder} />;
}

