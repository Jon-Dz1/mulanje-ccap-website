/** API base: empty = same-origin `/api` (use Vite dev proxy). Production: full API origin, e.g. `https://api.yourchurch.org` */
export function apiUrl(path: string): string {
  const raw = import.meta.env.VITE_API_URL as string | undefined;
  const base = typeof raw === "string" ? raw.trim().replace(/\/$/, "") : "";
  if (!base) return path.startsWith("/") ? path : `/${path}`;
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${base}${p}`;
}

export function mediaUrl(path: string): string {
  return path.startsWith("/media/") ? apiUrl(path) : path;
}
