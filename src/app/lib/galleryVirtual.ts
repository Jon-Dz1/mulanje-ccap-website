import type { GalleryFolder } from "../data/galleryFolders";

export type VirtualMediaKind = "image" | "video";

export type VirtualMediaItem = {
  id: string;
  kind: VirtualMediaKind;
  /** Image URL or video poster */
  thumbUrl: string;
  /** Video source when kind === "video" */
  videoUrl?: string;
  caption: string;
};

/** Short sample clip for demo rows; swap for your CDN or streaming URLs in production. */
const DEMO_VIDEO = "https://www.w3schools.com/html/mov_bbb.mp4";

function picsumSeed(folderSlug: string, kind: VirtualMediaKind, indexInKind: number) {
  const raw = `${folderSlug}|${kind}|${indexInKind}`;
  let h = 0;
  for (let i = 0; i < raw.length; i++) h = (h * 31 + raw.charCodeAt(i)) >>> 0;
  return `g${h.toString(16)}`;
}

function makeItem(
  folder: GalleryFolder,
  kind: VirtualMediaKind,
  indexInKind: number,
): VirtualMediaItem {
  const seed = picsumSeed(folder.slug, kind, indexInKind);
  const thumbUrl = `https://picsum.photos/seed/${seed}/800/600`;
  const n = indexInKind + 1;
  if (kind === "image") {
    return {
      id: `${folder.slug}-img-${indexInKind}`,
      kind: "image",
      thumbUrl,
      caption: `Photo ${n.toLocaleString()} · ${folder.title}`,
    };
  }
  return {
    id: `${folder.slug}-vid-${indexInKind}`,
    kind: "video",
    thumbUrl,
    videoUrl: DEMO_VIDEO,
    caption: `Video ${n.toLocaleString()} · ${folder.title}`,
  };
}

export type GalleryFilter = "all" | "image" | "video";

export type GalleryPageResult = {
  items: VirtualMediaItem[];
  page: number;
  totalPages: number;
  totalItems: number;
};

const PAGE_SIZE = 36;

function buildIndexList(
  folder: GalleryFolder,
  filter: GalleryFilter,
): { kind: VirtualMediaKind; indexInKind: number }[] {
  const { imageCount, videoCount } = folder;
  if (filter === "image") {
    return Array.from({ length: imageCount }, (_, i) => ({ kind: "image" as const, indexInKind: i }));
  }
  if (filter === "video") {
    return Array.from({ length: videoCount }, (_, i) => ({ kind: "video" as const, indexInKind: i }));
  }
  const images = Array.from({ length: imageCount }, (_, i) => ({ kind: "image" as const, indexInKind: i }));
  const videos = Array.from({ length: videoCount }, (_, i) => ({ kind: "video" as const, indexInKind: i }));
  return [...images, ...videos];
}

export function getGalleryFolderPage(
  folder: GalleryFolder,
  filter: GalleryFilter,
  requestedPage: number,
  pageSize: number = PAGE_SIZE,
): GalleryPageResult {
  const indexList = buildIndexList(folder, filter);
  const totalItems = indexList.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const page = Math.min(Math.max(1, requestedPage || 1), totalPages);
  const start = (page - 1) * pageSize;
  const slice = indexList.slice(start, start + pageSize);
  const items = slice.map(({ kind, indexInKind }) => makeItem(folder, kind, indexInKind));
  return { items, page, totalPages, totalItems };
}

export { PAGE_SIZE as GALLERY_PAGE_SIZE };
