/**
 * Folder-based gallery metadata. Counts represent capacity / catalog size for each album.
 * Only one page of thumbnails is rendered at a time (see galleryVirtual.ts) so the UI
 * scales to very large libraries (e.g. ~10k images + ~5k videos total across folders).
 */

export type GalleryFolder = {
  slug: string;
  title: string;
  description: string;
  coverUrl: string;
  imageCount: number;
  videoCount: number;
};

/** Totals across folders: designed to reflect a large parish media library. */
export const GALLERY_FOLDERS: GalleryFolder[] = [
  {
    slug: "worship-sermons",
    title: "Worship & sermons",
    description: "Lord’s Day services, preaching, liturgy, and special worship gatherings.",
    coverUrl:
      "https://images.unsplash.com/photo-1438232992991-995b7058bbb3?w=800&h=600&fit=crop&q=80",
    imageCount: 4200,
    videoCount: 2100,
  },
  {
    slug: "community-outreach",
    title: "Community & outreach",
    description: "Visits, mercy ministry, community projects, and regional witness.",
    coverUrl:
      "https://images.unsplash.com/photo-1529070538774-1843cb3265df?w=800&h=600&fit=crop&q=80",
    imageCount: 3100,
    videoCount: 1650,
  },
  {
    slug: "youth-families",
    title: "Youth & families",
    description: "Sunday school, youth events, guilds, and family fellowship.",
    coverUrl:
      "https://images.unsplash.com/photo-1544027993-37dbfe43562a?w=800&h=600&fit=crop&q=80",
    imageCount: 2500,
    videoCount: 1250,
  },
];

export function getGalleryFolderBySlug(slug: string | undefined): GalleryFolder | undefined {
  if (!slug) return undefined;
  return GALLERY_FOLDERS.find((f) => f.slug === slug);
}
