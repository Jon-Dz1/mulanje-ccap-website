import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";
import { mediaUrl } from "@/lib/apiBase";

export const STANDARD_INSTITUTION_CATEGORIES = ["School", "Hospital", "College", "Clinic", "Other"] as const;

const defaultInstitutionImages: Record<string, string> = {
  "mulanje-mission-hospital": PAGE_HEADER_IMAGES.hospital,
  "mulanje-mission-nursing-college": PAGE_HEADER_IMAGES.nursingCollege,
  "mulanje-mission-secondary-school": PAGE_HEADER_IMAGES.secondarySchool,
  "mulanje-mission-primary-school": PAGE_HEADER_IMAGES.primarySchool,
};

export function institutionCategoryLabel(category: string, slug?: string) {
  const value = category.trim();
  if (slug === "mulanje-mission-nursing-college" && value.toLowerCase() === "school") return "College";
  return STANDARD_INSTITUTION_CATEGORIES.find((standard) => standard.toLowerCase() === value.toLowerCase()) ?? value;
}

export function institutionImageUrl(imageUrl: string, slug: string) {
  return mediaUrl(imageUrl || defaultInstitutionImages[slug] || "");
}

export function institutionCategoryHeading(category: string) {
  switch (category.toLowerCase()) {
    case "hospital": return "Hospitals";
    case "school": return "Schools";
    case "college": return "Colleges";
    case "clinic": return "Clinics";
    case "other": return "Other institutions";
    default: return `${category} institutions`;
  }
}
