import type { GalleryFolder } from "../data/galleryFolders";

export type GalleryMediaItem = {
  id: string;
  kind: "image" | "video";
  mediaUrl: string;
  thumbUrl: string;
  videoUrl?: string;
  caption: string;
  description: string;
};

export type GalleryFilter = "all" | "image" | "video";

export type GalleryPageResult = {
  items: GalleryMediaItem[];
  page: number;
  totalPages: number;
  totalItems: number;
};

const PAGE_SIZE = 36;

export function getGalleryFolderPage(
  folder: GalleryFolder,
  filter: GalleryFilter,
  requestedPage: number,
  pageSize: number = PAGE_SIZE,
): GalleryPageResult {
  const filteredItems = filter === "all"
    ? folder.items
    : folder.items.filter((item) => item.kind === filter);
  const totalItems = filteredItems.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const page = Math.min(Math.max(1, requestedPage || 1), totalPages);
  const start = (page - 1) * pageSize;
  const items = filteredItems.slice(start, start + pageSize).map((item) => ({
    id: item.id,
    kind: item.kind,
    mediaUrl: item.url,
    thumbUrl: item.thumbUrl || (item.kind === "image" ? item.url : ""),
    videoUrl: item.kind === "video" ? item.url : undefined,
    caption: item.caption,
    description: item.description ?? "",
  }));
  return { items, page, totalPages, totalItems };
}

export { PAGE_SIZE as GALLERY_PAGE_SIZE };
