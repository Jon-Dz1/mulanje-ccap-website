import { DEMO_SERMON_AUDIO_URL } from "../lib/sermonAudioVirtual";

/** Highlighted latest message — swap for CMS “published” sermon. */
export const FEATURED_SERMON_AUDIO = {
  title: "Walking in faith",
  preacher: "Parish minister",
  date: "April 27, 2026",
  series: "Living Faith",
  description: "Exploring what it means to trust God in every season of life.",
  audioUrl: DEMO_SERMON_AUDIO_URL,
  fileSizeLabel: "38 MB",
  durationLabel: "52m",
} as const;
