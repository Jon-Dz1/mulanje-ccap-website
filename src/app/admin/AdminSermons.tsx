import { useCallback, useEffect, useRef, useState } from "react";
import { ImagePlus, Pause, Pencil, Play, Plus, Trash2, Upload } from "lucide-react";
import { apiUrl } from "@/lib/apiBase";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Progress } from "../components/ui/progress";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "../components/ui/dialog";
import ImageUploadEditor from "./ImageUploadEditor";

type Row = {
  id: string;
  title: string;
  preacher: string;
  dateLabel: string;
  series: string;
  description: string;
  sermonNotes: string;
  coverImageUrl: string;
  postedBy: string;
  audioUrl: string;
  mediaType: "audio" | "video";
  videoKind: "" | "short" | "full";
  videoSourceUrl: string;
  video480pUrl: string;
  video720pUrl: string;
  video1080pUrl: string;
  videoSizeBytes: string;
  fileSizeLabel: string;
  durationLabel: string;
  published: boolean;
};

type SermonForm = Omit<Row, "id" | "postedBy">;
type StatusFilter = "all" | "published" | "draft";

const MAX_MEDIA_BYTES = 200_000_000;

const emptyForm: SermonForm = {
  title: "",
  preacher: "",
  dateLabel: localDateInputValue(),
  series: "",
  description: "",
  sermonNotes: "",
  coverImageUrl: "",
  audioUrl: "",
  mediaType: "audio" as const,
  videoKind: "" as const,
  videoSourceUrl: "",
  video480pUrl: "",
  video720pUrl: "",
  video1080pUrl: "",
  videoSizeBytes: "0",
  fileSizeLabel: "",
  durationLabel: "",
  published: true,
};

function localDateInputValue() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatBytes(bytes: number) {
  if (bytes >= 1_000_000_000) return `${(bytes / 1_000_000_000).toFixed(2)} GB`;
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
  if (bytes >= 1_000) return `${Math.round(bytes / 1_000)} KB`;
  return `${bytes} B`;
}

function formatDuration(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = Math.floor(seconds % 60);
  if (hours) return `${hours}h ${minutes}m`;
  if (minutes) return `${minutes}m ${remainingSeconds}s`;
  return `${remainingSeconds}s`;
}

function formatDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const date = match
    ? new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
    : new Date(value);
  return Number.isNaN(date.getTime())
    ? value
  : new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date);
}

function resolveMediaUrl(value: string) {
  if (!value) return "";
  try {
    const parsed = new URL(value, window.location.origin);
    return parsed.pathname.startsWith("/media/") ? apiUrl(`${parsed.pathname}${parsed.search}`) : value;
  } catch {
    return value;
  }
}

function isCleanableMedia(value: string) {
  const filename = mediaFileName(value);
  return /^(?:sermon-cover-)?\d+-[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}(?:-(?:480|720|1080)p)?\.(?:mp3|m4a|mp4|m4v|mov|webm|mkv|jpg|jpeg|png|webp)$/i.test(filename);
}

function mediaFileName(value: string) {
  if (!value) return "";
  try {
    return decodeURIComponent(new URL(value, window.location.origin).pathname.split("/").pop() ?? "");
  } catch {
    return "";
  }
}

function isLocalMedia(value: string) {
  try {
    return new URL(value, window.location.origin).pathname.startsWith("/media/");
  } catch {
    return false;
  }
}

function readMediaDuration(file: File) {
  return new Promise<string>((resolve) => {
    const source = URL.createObjectURL(file);
    const media: HTMLMediaElement = file.type.startsWith("video/") ? document.createElement("video") : new Audio();
    media.preload = "metadata";
    media.onloadedmetadata = () => {
      URL.revokeObjectURL(source);
      resolve(Number.isFinite(media.duration) ? formatDuration(media.duration) : "");
    };
    media.onerror = () => {
      URL.revokeObjectURL(source);
      resolve("");
    };
    media.src = source;
  });
}

export default function AdminSermons() {
  const [rows, setRows] = useState<Row[]>([]);
  const [series, setSeries] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<SermonForm>(emptyForm);
  const [editing, setEditing] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [uploading, setUploading] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedMediaFileName, setSelectedMediaFileName] = useState("");
  const [audioInputMode, setAudioInputMode] = useState<"upload" | "link">("upload");
  const [addingSeries, setAddingSeries] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [seriesFilter, setSeriesFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const pendingUploadsRef = useRef(new Set<string>());

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch(apiUrl("/api/admin/sermons?page=1&limit=100"), { credentials: "include" });
      if (!r.ok) throw new Error("Failed to load");
      const data = (await r.json()) as { items?: Row[]; total?: number; totalPages?: number; series?: string[] };
      const items = Array.isArray(data.items) ? [...data.items] : [];
      const total = typeof data.total === "number" ? data.total : items.length;
      const totalPages = typeof data.totalPages === "number"
        ? data.totalPages
        : Math.max(1, Math.ceil(total / 100));
      for (let currentPage = 2; currentPage <= totalPages; currentPage += 1) {
        const next = await fetch(apiUrl(`/api/admin/sermons?page=${currentPage}&limit=100`), { credentials: "include" });
        if (!next.ok) throw new Error("Failed to load");
        const nextData = (await next.json()) as { items?: Row[] };
        if (Array.isArray(nextData.items)) items.push(...nextData.items);
      }
      setRows(items);
      setSeries(Array.isArray(data.series) ? data.series.filter((item): item is string => typeof item === "string" && Boolean(item.trim())) : []);
    } catch {
      setMsg("Could not load sermons.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function addSermon() {
    setEditing(null);
    setForm({ ...emptyForm, dateLabel: localDateInputValue() });
    setSelectedMediaFileName("");
    setAudioInputMode("upload");
    setAddingSeries(false);
    setMsg(null);
    setFormOpen(true);
  }

  function editSermon(row: Row) {
    setEditing(row.id);
    setForm({ ...row, dateLabel: row.dateLabel.slice(0, 10), sermonNotes: row.sermonNotes ?? "", coverImageUrl: row.coverImageUrl ?? "" });
    setSelectedMediaFileName(mediaFileName(row.mediaType === "video" ? row.videoSourceUrl : row.audioUrl));
    setAudioInputMode(isLocalMedia(row.audioUrl) ? "upload" : "link");
    setAddingSeries(false);
    setMsg(null);
    setFormOpen(true);
  }

  async function cleanupPendingUploads(additionalUrls: string[] = []) {
    const urls = [...new Set([...pendingUploadsRef.current, ...additionalUrls])];
    if (!urls.length) return true;
    try {
      const response = await fetch(apiUrl("/api/admin/media-upload"), {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ urls }),
      });
      if (!response.ok) {
        const error = (await response.json().catch(() => ({}))) as { error?: string };
        setMsg(error.error ?? "Could not remove temporary uploads.");
        return false;
      }
      pendingUploadsRef.current.clear();
      return true;
    } catch {
      setMsg("Could not reach the server to remove temporary uploads.");
      return false;
    }
  }

  function closeForm(open: boolean) {
    if (!open && (saving || uploading)) return;
    if (!open) {
      setMsg(null);
      void cleanupPendingUploads();
    }
    setFormOpen(open);
    if (!open) {
      setEditing(null);
      setForm({ ...emptyForm, dateLabel: localDateInputValue() });
      setSelectedMediaFileName("");
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (!form.title.trim()) { setMsg("Enter a sermon title."); return; }
    if (!form.preacher.trim()) { setMsg("Enter the preacher's name."); return; }
    if (!form.dateLabel.trim()) { setMsg("Choose the sermon date."); return; }
    if (form.mediaType === "audio" && !form.audioUrl.trim()) { setMsg("Upload an audio file or paste an audio link."); return; }
    if (form.mediaType === "video" && !form.video480pUrl && !form.video720pUrl && !form.video1080pUrl) { setMsg("Upload a video file before saving this video sermon."); return; }
    const replacedRow = editing ? rows.find((row) => row.id === editing) : undefined;
    const retainedMediaUrls = new Set([
      form.audioUrl,
      form.videoSourceUrl,
      form.video480pUrl,
      form.video720pUrl,
      form.video1080pUrl,
      form.coverImageUrl,
    ]);
    const replacedMediaUrls = [
      replacedRow?.audioUrl,
      replacedRow?.videoSourceUrl,
      replacedRow?.video480pUrl,
      replacedRow?.video720pUrl,
      replacedRow?.video1080pUrl,
      replacedRow?.coverImageUrl,
    ].filter((value): value is string => Boolean(value && isCleanableMedia(value) && !retainedMediaUrls.has(value)));
    setSaving(true);
    const saveRequest = (allowDuplicate = false) => fetch(apiUrl(editing ? `/api/admin/sermons/${editing}` : "/api/admin/sermons"), {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ ...form, ...(editing ? {} : { allowDuplicate }) }),
    });
    try {
      let response = await saveRequest();
      if (!response.ok) {
        const error = (await response.json().catch(() => ({}))) as { error?: string; details?: { fieldErrors?: Record<string, string[]> } };
        if (!editing && response.status === 409 && error.error && window.confirm(`${error.error}\n\nSave another sermon anyway?`)) {
          response = await saveRequest(true);
        } else {
          const fieldErrors = Object.entries(error.details?.fieldErrors ?? {}).flatMap(([field, messages]) => messages.map((message) => `${field}: ${message}`));
          setMsg(fieldErrors.length ? fieldErrors.join(" ") : (error.error ?? "Save failed."));
          return;
        }
      }
      if (!response.ok) {
        const error = (await response.json().catch(() => ({}))) as { error?: string };
        setMsg(error.error ?? "Save failed.");
        return;
      }
      pendingUploadsRef.current.clear();
      const cleaned = await cleanupPendingUploads(replacedMediaUrls);
      setFormOpen(false);
      setEditing(null);
      setForm({ ...emptyForm, dateLabel: localDateInputValue() });
      setSelectedMediaFileName("");
      setAddingSeries(false);
      await load();
      if (cleaned) setMsg(editing ? "Sermon updated." : form.published ? "Sermon published." : "Sermon saved as draft.");
    } catch {
      setMsg("Could not reach the server. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this sermon? The audio file will be removed too.")) return;
    setMsg(null);
    try {
      const response = await fetch(apiUrl(`/api/admin/sermons/${id}`), { method: "DELETE", credentials: "include" });
      if (!response.ok) {
        setMsg(((await response.json().catch(() => ({}))) as { error?: string }).error ?? "Delete failed.");
        return;
      }
      await load();
      setMsg("Sermon deleted.");
    } catch {
      setMsg("Could not reach the server. Please try again.");
    }
  }

  async function uploadFile(file: File | undefined, field: "audioUrl" | "videoSourceUrl") {
    if (!file) return;
    if (file.size > MAX_MEDIA_BYTES) {
      setMsg("Media files must be 200 MB or smaller.");
      return;
    }
    if (field === "audioUrl" && file.size < 1024) {
      setMsg("This audio file is too small to be valid. Choose an MP3 or M4A recording.");
      return;
    }
    if (field === "audioUrl" && !/\.(mp3|m4a)$/i.test(file.name)) {
      setMsg("Choose an MP3 or M4A audio file.");
      return;
    }
    if (field === "videoSourceUrl" && !/\.(mp4|m4v|mov|webm|mkv)$/i.test(file.name)) {
      setMsg("Choose an MP4, M4V, MOV, WebM, or MKV video file.");
      return;
    }
    setUploading(field);
    setUploadProgress(0);
    setMsg(null);
    const durationLabel = await readMediaDuration(file);
    const body = new FormData();
    body.append("file", file);
    try {
      const { ok, data } = await new Promise<{
        ok: boolean;
        data: { url?: string; bytes?: number; durationLabel?: string; error?: string; mediaType?: "audio" | "video"; videoSourceUrl?: string; video480pUrl?: string; video720pUrl?: string; video1080pUrl?: string; variants?: { source: string; video480pUrl: string; video720pUrl: string; video1080pUrl: string } | null };
      }>((resolve, reject) => {
        const request = new XMLHttpRequest();
        request.open("POST", apiUrl("/api/admin/media-upload"));
        request.withCredentials = true;
        request.upload.onprogress = (event) => {
          if (event.lengthComputable) setUploadProgress(Math.round((event.loaded / event.total) * 100));
        };
        request.onerror = () => reject(new Error("Upload failed. Check the API connection."));
        request.onload = () => {
          let data: { url?: string; bytes?: number; durationLabel?: string; error?: string; mediaType?: "audio" | "video"; videoSourceUrl?: string; video480pUrl?: string; video720pUrl?: string; video1080pUrl?: string; variants?: { source: string; video480pUrl: string; video720pUrl: string; video1080pUrl: string } | null };
          try {
            data = JSON.parse(request.responseText) as typeof data;
          } catch {
            data = {};
          }
          resolve({ ok: request.status >= 200 && request.status < 300, data });
        };
        request.send(body);
      });
      if (!ok || !data.url) { setMsg(data.error ?? "Upload failed."); return; }
      const uploadedUrl = data.url;
      for (const url of [data.url, data.videoSourceUrl, data.video480pUrl, data.video720pUrl, data.video1080pUrl]) {
        if (url) pendingUploadsRef.current.add(url);
      }
      setSelectedMediaFileName(file.name);
      setForm((current) => ({
        ...current,
        [field]: uploadedUrl,
        ...(field === "audioUrl" ? { fileSizeLabel: formatBytes(data.bytes ?? file.size), durationLabel: data.durationLabel || durationLabel } : {
          mediaType: data.mediaType ?? current.mediaType,
          videoSourceUrl: data.videoSourceUrl || data.variants?.source || uploadedUrl,
          video480pUrl: data.video480pUrl || data.variants?.video480pUrl || current.video480pUrl,
          video720pUrl: data.video720pUrl || data.variants?.video720pUrl || current.video720pUrl,
          video1080pUrl: data.video1080pUrl || data.variants?.video1080pUrl || current.video1080pUrl,
          videoSizeBytes: String(data.bytes ?? 0),
          fileSizeLabel: formatBytes(data.bytes ?? file.size),
          durationLabel,
        }),
      }));
      setMsg("Upload complete. Save the sermon to publish it.");
    } catch (error) {
      setMsg(error instanceof Error ? error.message : "Upload failed.");
    }
    finally { setUploading(null); }
  }

  async function uploadCover(file: File) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Choose a JPG, PNG, or WebP image.");
    if (file.size > 10 * 1024 * 1024) throw new Error("Cover images must be 10 MB or smaller.");
    setUploading("cover");
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch(apiUrl("/api/admin/sermon-cover-upload"), { method: "POST", credentials: "include", body });
      const result = await response.json().catch(() => ({})) as { url?: string; mediaType?: string; error?: string };
      if (!response.ok || !result.url) throw new Error(result.error ?? "Image upload failed.");
      pendingUploadsRef.current.add(result.url);
      setForm((current) => ({ ...current, coverImageUrl: result.url! }));
      setMsg("Cover image uploaded. Save the sermon to keep it.");
    } finally {
      setUploading(null);
    }
  }

  const query = search.trim().toLocaleLowerCase();
  const filteredRows = rows.filter((row) => {
    const matchesSearch = !query || [row.title, row.preacher, row.series, row.description, row.sermonNotes]
      .some((value) => value.toLocaleLowerCase().includes(query));
    const matchesSeries = seriesFilter === "all" || row.series === seriesFilter;
    const matchesStatus = statusFilter === "all" || row.published === (statusFilter === "published");
    return matchesSearch && matchesSeries && matchesStatus;
  });
  const pageSize = 10;
  const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const visibleRows = filteredRows.slice((page - 1) * pageSize, page * pageSize);
  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  return (
    <div className="max-w-5xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div><h1 className="text-3xl font-semibold text-white">Sermons</h1><p className="mt-1 text-xs text-amber-200/60">{rows.filter((row) => row.published).length} published · {rows.filter((row) => !row.published).length} drafts</p></div>
        <Button type="button" onClick={addSermon}><Plus className="size-4" aria-hidden /> Add sermon</Button>
      </header>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(11rem,0.55fr)_minmax(10rem,0.45fr)]">
        <Input aria-label="Search sermons" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search sermons…" className="border-orange-900/50 bg-stone-900/80 text-white" />
        <select aria-label="Filter by sermon series" value={seriesFilter} onChange={(event) => { setSeriesFilter(event.target.value); setPage(1); }} className="h-10 w-full rounded-md border border-orange-900/50 bg-stone-900/80 px-3 text-white">
          <option value="all">All series</option>
          {series.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        <select aria-label="Filter by publication status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value as StatusFilter); setPage(1); }} className="h-10 w-full rounded-md border border-orange-900/50 bg-stone-900/80 px-3 text-white">
          <option value="all">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </select>
      </div>
      {msg && !formOpen ? <p className="text-sm text-amber-200/90" role="status">{msg}</p> : null}
      {loading ? <p className="text-amber-200/80 text-sm">Loading…</p> : visibleRows.length ? (
        <ul className="divide-y divide-orange-900/40 overflow-hidden rounded-xl border border-orange-900/40 bg-black/20">
          {visibleRows.map((row) => (
            <li key={row.id} className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 sm:grid-cols-[4rem_minmax(0,1fr)_auto_auto] sm:gap-4">
              <div className="relative flex size-14 items-center justify-center rounded-md bg-orange-950/70 text-orange-200/60" aria-hidden>
                <ImagePlus className="size-5" />
                {row.coverImageUrl ? <img src={resolveMediaUrl(row.coverImageUrl)} alt="" className="absolute inset-0 size-14 rounded-md bg-stone-900 object-cover" loading="lazy" onError={(event) => { event.currentTarget.style.display = "none"; }} /> : null}
              </div>
              <div className="min-w-0">
                <p className="truncate font-medium text-white">{row.title}</p>
                <p className="truncate text-xs text-stone-400">{formatDate(row.dateLabel)} · {row.preacher}{row.series ? ` · ${row.series}` : ""} · {row.postedBy}</p>
                <SermonPreview
                  url={resolveMediaUrl(row.mediaType === "audio" ? row.audioUrl : row.videoSourceUrl || row.video720pUrl || row.video480pUrl || row.video1080pUrl)}
                  duration={row.durationLabel}
                  title={row.title}
                  mediaType={row.mediaType}
                />
              </div>
              <span className={`hidden rounded-full px-2.5 py-1 text-xs font-medium sm:inline-flex ${row.published ? "bg-green-950/70 text-green-300" : "bg-stone-800 text-stone-300"}`}>{row.published ? "Published" : "Draft"}</span>
              <div className="col-span-3 flex justify-end gap-2 sm:col-span-1">
                <Button type="button" variant="outline" size="sm" onClick={() => editSermon(row)}><Pencil className="size-4" /> Edit</Button>
                <Button type="button" variant="destructiveOutline" size="sm" onClick={() => void remove(row.id)}><Trash2 className="size-4" /> Delete</Button>
              </div>
              <span className={`col-start-2 text-xs sm:hidden ${row.published ? "text-green-300" : "text-stone-300"}`}>{row.published ? "Published" : "Draft"}</span>
            </li>
          ))}
        </ul>
      ) : <p className="rounded-lg border border-orange-900/35 bg-black/20 p-5 text-sm text-stone-400">{rows.length ? "No sermons match these filters." : "No sermons yet. Add the first sermon to get started."}</p>}
      {!loading && filteredRows.length ? (
        <nav className="flex items-center justify-between gap-4 text-sm text-stone-400" aria-label="Sermon pages">
          <span>Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filteredRows.length)} of {filteredRows.length}</span>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
            <span className="flex items-center px-2 text-stone-300">Page {page} of {pageCount}</span>
            <Button type="button" variant="outline" size="sm" disabled={page >= pageCount} onClick={() => setPage((value) => value + 1)}>Next</Button>
          </div>
        </nav>
      ) : null}
      <Dialog open={formOpen} onOpenChange={closeForm}>
        <DialogContent className="admin-modal h-[calc(100dvh-48px)] max-h-[calc(100dvh-48px)] w-[calc(100vw-24px)] overflow-hidden border-orange-900/50 bg-[#21110c] p-4 text-amber-50 sm:max-w-2xl sm:p-6">
          <DialogHeader><DialogTitle className="text-left text-xl text-white">{editing ? "Edit sermon" : "Add sermon"}</DialogTitle></DialogHeader>
      <form onSubmit={save} className="admin-modal-form">
        <div className="admin-modal-body space-y-4 overscroll-contain pr-2">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label className="text-amber-100/90">Title<span className="ml-1 text-red-400" aria-hidden="true">*</span></Label>
            <Input
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="bg-stone-900/80 border-orange-900/50 text-white"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-amber-100/90">Preacher<span className="ml-1 text-red-400" aria-hidden="true">*</span></Label>
            <Input
              list="sermon-preacher-suggestions"
              value={form.preacher}
              onChange={(e) => setForm((f) => ({ ...f, preacher: e.target.value }))}
              className="bg-stone-900/80 border-orange-900/50 text-white"
            />
            <datalist id="sermon-preacher-suggestions">
              {[...new Set(rows.map((row) => row.preacher.trim()).filter(Boolean))].map((name) => <option key={name} value={name} />)}
            </datalist>
          </div>
          <div className="space-y-2">
            <Label className="text-amber-100/90">Series</Label>
            {addingSeries ? (
              <div className="space-y-2">
                <Input
                  autoFocus
                  value={form.series}
                  onChange={(e) => setForm((f) => ({ ...f, series: e.target.value }))}
                  placeholder="New series name"
                  className="bg-stone-900/80 border-orange-900/50 text-white"
                />
                <button type="button" onClick={() => setAddingSeries(false)} className="text-xs text-amber-200 underline">Choose an existing series</button>
              </div>
            ) : (
              <select
                value={form.series}
                onChange={(e) => {
                  if (e.target.value === "__add_new__") {
                    setAddingSeries(true);
                    setForm((f) => ({ ...f, series: "" }));
                  } else {
                    setForm((f) => ({ ...f, series: e.target.value }));
                  }
                }}
                className="w-full rounded-md border border-orange-900/50 bg-stone-900/80 px-3 py-2 text-white"
              >
                <option value="">Select a series</option>
                {series.map((item) => <option key={item} value={item}>{item}</option>)}
                <option value="__add_new__">Add new series…</option>
              </select>
            )}
          </div>
          <div className="space-y-2">
            <Label className="text-amber-100/90">Date<span className="ml-1 text-red-400" aria-hidden="true">*</span></Label>
            <Input
              type="date"
              value={form.dateLabel}
              onChange={(e) => setForm((f) => ({ ...f, dateLabel: e.target.value }))}
              className="bg-stone-900/80 border-orange-900/50 text-white"
            />
            <p className="text-xs text-amber-200/70">mm / dd / yyyy{form.dateLabel ? ` · ${formatDate(form.dateLabel)}` : ""}</p>
          </div>
          <div className="space-y-2">
            <Label className="text-amber-100/90">Media type</Label>
            <select value={form.mediaType} onChange={(e) => {
              const mediaType = e.target.value as Row["mediaType"];
              setForm((current) => ({ ...current, mediaType }));
              setSelectedMediaFileName(mediaFileName(mediaType === "audio" ? form.audioUrl : form.videoSourceUrl));
            }} className="w-full rounded-md bg-stone-900/80 border border-orange-900/50 text-white px-3 py-2">
              <option value="audio">Audio sermon</option><option value="video">Video sermon</option>
            </select>
          </div>
          {form.mediaType === "video" ? <>
            <div className="space-y-2">
              <Label className="text-amber-100/90">Video length</Label>
              <select value={form.videoKind} onChange={(e) => setForm((f) => ({ ...f, videoKind: e.target.value as Row["videoKind"] }))} className="w-full rounded-md bg-stone-900/80 border border-orange-900/50 text-white px-3 py-2">
                <option value="">Select length</option><option value="short">Short sermon</option><option value="full">Full sermon</option>
              </select>
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label className="text-amber-100/90">Video source<span className="ml-1 text-red-400" aria-hidden="true">*</span></Label>
              <label className="inline-flex cursor-pointer items-center rounded-md bg-orange-700 px-3 py-2 text-sm text-white hover:bg-orange-600">
                {form.videoSourceUrl ? "Replace file" : "Choose video file"}
                <input type="file" accept=".mp4,.m4v,.mov,.webm,.mkv,video/mp4,video/webm" disabled={!!uploading} onChange={(e) => {
                  void uploadFile(e.target.files?.[0], "videoSourceUrl");
                  e.currentTarget.value = "";
                }} className="sr-only" />
              </label>
              <p className="text-xs text-amber-200/70">MP4, M4V, MOV, WebM, or MKV · up to 200 MB. The server creates 480p, 720p Standard, and 1080p Premium files.</p>
              {selectedMediaFileName ? <div className="flex flex-wrap items-center gap-2 text-sm text-amber-100"><span className="truncate">{selectedMediaFileName}</span><SermonPreview url={resolveMediaUrl(form.videoSourceUrl || form.video480pUrl)} duration={form.durationLabel} title="selected video" mediaType="video" /></div> : null}
              {uploading === "videoSourceUrl" ? <div className="space-y-1"><Progress value={uploadProgress} aria-label="Video upload progress" /><p className="text-xs text-amber-200/70">{uploadProgress}% uploaded</p></div> : null}
              {form.videoSourceUrl ? <p className="text-xs text-emerald-300">Three quality versions are ready to publish.</p> : null}
              <div className="flex flex-wrap gap-4 text-xs text-amber-100/80"><span>Duration: {form.durationLabel || "shown after upload"}</span><span>File size: {form.fileSizeLabel || "shown after upload"}</span></div>
            </div>
          </> : null}
          {form.mediaType === "audio" ? <div className="space-y-3 sm:col-span-2">
            <Label className="text-amber-100/90">Audio source<span className="ml-1 text-red-400" aria-hidden="true">*</span></Label>
            <div className="flex w-fit rounded-lg border border-orange-900/50 bg-stone-900/70 p-1" role="group" aria-label="Audio source type">
              <button type="button" onClick={() => setAudioInputMode("upload")} aria-pressed={audioInputMode === "upload"} className={`rounded-md px-3 py-2 text-sm ${audioInputMode === "upload" ? "bg-orange-700 text-white" : "text-amber-100/75"}`}>Upload a file</button>
              <button type="button" onClick={() => setAudioInputMode("link")} aria-pressed={audioInputMode === "link"} className={`rounded-md px-3 py-2 text-sm ${audioInputMode === "link" ? "bg-orange-700 text-white" : "text-amber-100/75"}`}>Paste a link</button>
            </div>
            {audioInputMode === "upload" ? (
              <div className="space-y-2">
                <label className="inline-flex cursor-pointer items-center rounded-md bg-orange-700 px-3 py-2 text-sm text-white hover:bg-orange-600">
                  {form.audioUrl ? "Replace file" : "Choose audio file"}
                  <input type="file" accept=".mp3,.m4a,audio/mpeg,audio/mp4" disabled={!!uploading} onChange={(e) => {
                    void uploadFile(e.target.files?.[0], "audioUrl");
                    e.currentTarget.value = "";
                  }} className="sr-only" />
                </label>
                <p className="text-xs text-amber-200/70">MP3 or M4A · up to 200 MB</p>
                {form.audioUrl ? <div className="flex flex-wrap items-center gap-2 text-sm text-amber-100"><span className="max-w-full truncate">{selectedMediaFileName || mediaFileName(form.audioUrl)}</span><SermonPreview url={resolveMediaUrl(form.audioUrl)} duration={form.durationLabel} title="selected audio" /></div> : null}
                {uploading === "audioUrl" ? <div className="space-y-1"><Progress value={uploadProgress} aria-label="Audio upload progress" /><p className="text-xs text-amber-200/70">{uploadProgress}% uploaded</p></div> : null}
              </div>
            ) : (
              <Input
                type="url"
                value={form.audioUrl}
                onChange={(e) => {
                  setForm((f) => ({ ...f, audioUrl: e.target.value, fileSizeLabel: "", durationLabel: "" }));
                  setSelectedMediaFileName(mediaFileName(e.target.value));
                }}
                placeholder="https://…"
                className="bg-stone-900/80 border-orange-900/50 text-white"
              />
            )}
            {audioInputMode === "link" && form.audioUrl ? (
              <audio className="hidden" preload="metadata" src={form.audioUrl} onLoadedMetadata={(event) => {
                const duration = event.currentTarget.duration;
                if (Number.isFinite(duration)) setForm((f) => ({ ...f, durationLabel: formatDuration(duration) }));
              }} />
            ) : null}
            <div className="flex flex-wrap gap-4 text-xs text-amber-100/80">
              <span>Duration: {form.durationLabel || "available after audio is read"}</span>
              <span>File size: {form.fileSizeLabel || (audioInputMode === "link" ? "not available for external links" : "shown after upload")}</span>
            </div>
          </div> : null}
          <div className="space-y-2 sm:col-span-2">
            <Label className="text-amber-100/90">Description</Label>
            <Textarea
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              rows={3}
              className="bg-stone-900/80 border-orange-900/50 text-white"
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label className="text-amber-100/90">Sermon notes and Bible verses (optional)</Label>
            <Textarea
              value={form.sermonNotes}
              onChange={(e) => setForm((f) => ({ ...f, sermonNotes: e.target.value }))}
              rows={4}
              placeholder="Add preacher notes, Scripture references, or key points."
              className="bg-stone-900/80 border-orange-900/50 text-white"
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label className="text-amber-100/90">Cover image or thumbnail (optional)</Label>
            <ImageUploadEditor accept="image/jpeg,image/png,image/webp" disabled={!!uploading || saving} ariaLabel="Upload sermon cover image" onFileReady={uploadCover} className="block w-full text-xs text-amber-200/75 file:mr-3 file:rounded-md file:border-0 file:bg-orange-700 file:px-3 file:py-2 file:text-white" />
            <p className="text-xs text-amber-200/70">JPG, PNG, or WebP · up to 10 MB (optimized automatically)</p>
            {form.coverImageUrl ? <div className="space-y-2"><img src={resolveMediaUrl(form.coverImageUrl)} alt="Sermon cover preview" className="max-h-48 w-full rounded-md border border-orange-900/40 object-cover" /><Button type="button" variant="destructiveOutline" size="sm" onClick={() => setForm((current) => ({ ...current, coverImageUrl: "" }))}>Remove cover image</Button></div> : null}
          </div>
        </div>
        {msg ? <p className="text-sm text-red-300" role="alert">{msg}</p> : null}
        </div>
        <DialogFooter className="admin-modal-footer shrink-0 border-t border-orange-900/40 bg-[#21110c] pt-4">
          <Button type="button" variant="outline" onClick={() => closeForm(false)} disabled={saving || !!uploading}>Cancel</Button>
          <select aria-label="Sermon status" value={form.published ? "published" : "draft"} disabled={saving} onChange={(event) => setForm((current) => ({ ...current, published: event.target.value === "published" }))} className="h-9 rounded-md border border-orange-900/50 bg-stone-900 px-3 text-sm text-white disabled:opacity-50">
            <option value="draft">Save as draft</option>
            <option value="published">Publish now</option>
          </select>
          <Button type="submit" disabled={!!uploading || saving}><Upload className="size-4" />{saving ? "Saving…" : editing ? "Update sermon" : form.published ? "Publish sermon" : "Save draft"}</Button>
        </DialogFooter>
      </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SermonPreview({ url, duration, title, mediaType = "audio" }: { url: string; duration: string; title: string; mediaType?: Row["mediaType"] }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [detectedDuration, setDetectedDuration] = useState("");
  const [playbackError, setPlaybackError] = useState(false);

  async function togglePlayback() {
    const media = mediaType === "video" ? videoRef.current : audioRef.current;
    if (!media || !url) return;
    if (playing) {
      media.pause();
      setPlaying(false);
      return;
    }
    try {
      await media.play();
      setPlaybackError(false);
      setPlaying(true);
    } catch {
      setPlaybackError(true);
      setPlaying(false);
    }
  }

  return (
    <div className="mt-2 flex items-center gap-2 text-xs text-amber-200/75">
      <button type="button" disabled={!url} onClick={() => void togglePlayback()} aria-label={`${playing ? "Pause" : "Play"} ${title}`} className="inline-flex size-7 items-center justify-center rounded-full border border-orange-800/60 text-amber-100 hover:bg-orange-950 disabled:opacity-40">
        {playing ? <Pause className="size-3.5" aria-hidden /> : <Play className="ml-0.5 size-3.5" aria-hidden />}
      </button>
      <span>{duration || detectedDuration || "Duration unavailable"}</span>
      {mediaType === "video" ? <video
        ref={videoRef}
        src={url || undefined}
        preload="metadata"
        className="hidden"
        onLoadedMetadata={(event) => {
          const value = event.currentTarget.duration;
          if (Number.isFinite(value)) setDetectedDuration(formatDuration(value));
        }}
        onEnded={() => setPlaying(false)}
        onPause={() => setPlaying(false)}
        onPlay={() => setPlaying(true)}
      /> : <audio
        ref={audioRef}
        src={url || undefined}
        preload="metadata"
        className="hidden"
        onLoadedMetadata={(event) => {
          const value = event.currentTarget.duration;
          if (Number.isFinite(value)) setDetectedDuration(formatDuration(value));
        }}
        onEnded={() => setPlaying(false)}
        onPause={() => setPlaying(false)}
        onPlay={() => setPlaying(true)}
      />}
      {playbackError ? <span role="alert" className="text-red-300">Audio unavailable</span> : null}
    </div>
  );
}
