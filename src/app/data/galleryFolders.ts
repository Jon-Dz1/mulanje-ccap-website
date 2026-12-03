export type GalleryMedia = {
  id: string;
  kind: "image" | "video";
  url: string;
  thumbUrl: string;
  caption: string;
  description: string;
};

export type GalleryFolder = {
  id: string;
  slug: string;
  title: string;
  description: string;
  eventDate: string;
  coverUrl: string;
  imageCount: number;
  videoCount: number;
  items: GalleryMedia[];
};
