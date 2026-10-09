/**
 * Paginated sermon-audio catalog. Replace with API responses that return signed URLs
 * and real metadata; totals can reach ~10k+ without loading all rows in the browser.
 */

export const SERMON_AUDIO_CATALOG_TOTAL = 10_000;
export const SERMON_AUDIO_PAGE_SIZE = 12;

/** Public-domain style demo stream (replace with your uploaded files / CDN). */
export const DEMO_SERMON_AUDIO_URL =
  "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3";

export type SermonAudioItem = {
  id: string;
  title: string;
  preacher: string;
  dateLabel: string;
  series: string;
  description: string;
  audioUrl: string;
  /** Human-readable; supports small clips through multi-hour archives (MB–GB). */
  fileSizeLabel: string;
  durationLabel: string;
};

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function formatBytes(bytes: number): string {
  if (bytes >= 1_000_000_000) return `${(bytes / 1_000_000_000).toFixed(2)} GB`;
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
  if (bytes >= 1_000) return `${Math.round(bytes / 1_000)} KB`;
  return `${bytes} B`;
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

const seriesPool = [
  "Living Faith",
  "Spiritual Foundations",
  "Christ in the Scriptures",
  "Lord's Day preaching",
  "Season of Lent",
  "Advent & Christmas",
] as const;

const titles = [
  "Grace for today",
  "Walking in obedience",
  "The shepherd and the sheep",
  "Word and sacrament",
  "Prayer in the parish",
  "Hope under pressure",
  "Faithful in little",
  "The cost of discipleship",
  "Light for the nations",
  "Rest for the weary",
] as const;

export type SermonAudioPageResult = {
  items: SermonAudioItem[];
  page: number;
  totalPages: number;
  totalItems: number;
};

export function getSermonAudioPage(requestedPage: number): SermonAudioPageResult {
  const totalItems = SERMON_AUDIO_CATALOG_TOTAL;
  const totalPages = Math.max(1, Math.ceil(totalItems / SERMON_AUDIO_PAGE_SIZE));
  const page = Math.min(Math.max(1, requestedPage || 1), totalPages);
  const start = (page - 1) * SERMON_AUDIO_PAGE_SIZE;
  const count = Math.min(SERMON_AUDIO_PAGE_SIZE, totalItems - start);

  const items: SermonAudioItem[] = [];
  for (let i = 0; i < count; i++) {
    const globalIndex = start + i;
    const rand = mulberry32(globalIndex + 1);
    const bytes = Math.floor(400_000 + rand() * 2.8e9);
    const seconds = Math.floor(120 + rand() * 14_400);
    const day = 1 + (globalIndex % 28);
    const month = 1 + (globalIndex % 12);
    const year = 2018 + (globalIndex % 8);
    items.push({
      id: `audio-${globalIndex}`,
      title: `${titles[globalIndex % titles.length]} (${globalIndex + 1})`,
      preacher: globalIndex % 3 === 0 ? "Parish minister" : "Guest preacher",
      dateLabel: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
      series: seriesPool[globalIndex % seriesPool.length],
      description: "Parish sermon recording.",
      audioUrl: DEMO_SERMON_AUDIO_URL,
      fileSizeLabel: formatBytes(bytes),
      durationLabel: formatDuration(seconds),
    });
  }

  return { items, page, totalPages, totalItems };
}
