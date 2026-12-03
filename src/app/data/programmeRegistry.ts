import { DEFAULT_PROGRAMME_PAGES } from "./programmeDefaults";

export const PROGRAMME_REGISTRY = DEFAULT_PROGRAMME_PAGES.map((programme) => ({
  slug: programme.slug,
  updateTag: programme.updateTag,
  title: programme.title,
  summary: programme.summary,
  spotlightText: programme.spotlightText,
  image: programme.image,
  hideFromHome: !programme.showOnHome,
}));

export const HOME_PROGRAMMES = PROGRAMME_REGISTRY.filter((programme) => !programme.hideFromHome);
export type ProgrammeRegistryItem = (typeof PROGRAMME_REGISTRY)[number];
export const PROGRAMME_UPDATE_TAGS = PROGRAMME_REGISTRY.map(({ updateTag }) => updateTag);

export function isProgrammeUpdateTag(tag: string): boolean {
  return PROGRAMME_UPDATE_TAGS.includes(tag);
}
