import { useCallback, useEffect, useState } from "react";
import { Trash2, Upload } from "lucide-react";
import { apiUrl } from "@/lib/apiBase";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";

type Row = {
  id: string;
  title: string;
  preacher: string;
  dateLabel: string;
  series: string;
  description: string;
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

type SermonForm = Omit<Row, "id">;

const emptyForm: SermonForm = {
  title: "",
  preacher: "",
  dateLabel: new Date().toISOString().slice(0, 10),
  series: "",
  description: "",
  postedBy: "Admin",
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

function formatBytes(bytes: number) {
  if (bytes >= 1_000_000_000) return `${(bytes / 1_000_000_000).toFixed(2)} GB`;
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
  if (bytes >= 1_000) return `${Math.round(bytes / 1_000)} KB`;
  return `${bytes} B`;
}

export default function AdminSermons() {
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<SermonForm>(emptyForm);
  const [msg, setMsg] = useState<string | null>(null);
  const [uploading, setUploading] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch(apiUrl("/api/admin/sermons?limit=100"), { credentials: "include" });
      if (!r.ok) throw new Error("Failed to load");
      const data = (await r.json()) as { items: Row[]; total: number };
      setRows(data.items);
      setTotal(data.total);
    } catch {
      setMsg("Could not load sermons.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const r = await fetch(apiUrl("/api/admin/sermons"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(form),
    });
    if (!r.ok) {
      const err = (await r.json().catch(() => ({}))) as { error?: string; details?: { fieldErrors?: Record<string, string[]> } };
      const fieldErrors = Object.entries(err.details?.fieldErrors ?? {}).flatMap(([field, messages]) => messages.map((message) => `${field}: ${message}`));
      setMsg(fieldErrors.length ? fieldErrors.join(" ") : (err.error ?? "Save failed"));
      return;
    }
    setForm(emptyForm);
    await load();
    setMsg("Saved.");
  }

  async function remove(id: string) {
    if (!confirm("Delete this sermon?")) return;
    await fetch(apiUrl(`/api/admin/sermons/${id}`), { method: "DELETE", credentials: "include" });
    await load();
  }

  async function uploadFile(file: File | undefined, field: "audioUrl" | "videoSourceUrl") {
    if (!file) return;
    setUploading(field);
    setMsg(null);
    const body = new FormData();
    body.append("file", file);
    try {
      const r = await fetch(apiUrl("/api/admin/media-upload"), { method: "POST", credentials: "include", body });
      const data = (await r.json().catch(() => ({}))) as { url?: string; bytes?: number; error?: string; mediaType?: "audio" | "video"; videoSourceUrl?: string; video480pUrl?: string; video720pUrl?: string; video1080pUrl?: string; variants?: { source: string; video480pUrl: string; video720pUrl: string; video1080pUrl: string } | null };
      if (!r.ok || !data.url) { setMsg(data.error ?? "Upload failed."); return; }
      const uploadedUrl = data.url;
      setForm((current) => ({
        ...current,
        [field]: uploadedUrl,
        ...(field === "audioUrl" ? { fileSizeLabel: formatBytes(data.bytes ?? 0) } : {
          mediaType: data.mediaType ?? current.mediaType,
          videoSourceUrl: data.videoSourceUrl || data.variants?.source || uploadedUrl,
          video480pUrl: data.video480pUrl || data.variants?.video480pUrl || current.video480pUrl,
          video720pUrl: data.video720pUrl || data.variants?.video720pUrl || current.video720pUrl,
          video1080pUrl: data.video1080pUrl || data.variants?.video1080pUrl || current.video1080pUrl,
          videoSizeBytes: String(data.bytes ?? 0),
        }),
      }));
      setMsg("Upload complete. Save the sermon to publish it.");
    } catch { setMsg("Upload failed. Check the API connection."); }
    finally { setUploading(null); }
  }
  return (
    <div className="max-w-4xl space-y-10">
      <div>
        <h1 className="text-3xl font-semibold text-white">Sermon audio</h1>
        <p className="text-sm text-amber-200/75 mt-1">{total} recording(s) in database.</p>
      </div>

      <form onSubmit={create} className="rounded-xl border border-orange-900/40 bg-black/25 p-6 space-y-4">
        <h2 className="text-lg font-medium text-white">Add recording</h2>
        <p className="text-xs text-amber-200/70">
          Upload a file here or paste a URL from HTTPS storage. Video uploads and external video files are limited to 5 GB.
        </p>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label className="text-amber-100/90">Title</Label>
            <Input
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="bg-stone-900/80 border-orange-900/50 text-white"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-amber-100/90">Media type</Label>
            <select value={form.mediaType} onChange={(e) => setForm((f) => ({ ...f, mediaType: e.target.value as Row["mediaType"] }))} className="w-full rounded-md bg-stone-900/80 border border-orange-900/50 text-white px-3 py-2">
              <option value="audio">Audio sermon</option><option value="video">Video sermon</option>
            </select>
          </div>
          {form.mediaType === "video" ? <>
            <div className="space-y-2"><Label className="text-amber-100/90">Video length</Label><select value={form.videoKind} onChange={(e) => setForm((f) => ({ ...f, videoKind: e.target.value as Row["videoKind"] }))} className="w-full rounded-md bg-stone-900/80 border border-orange-900/50 text-white px-3 py-2"><option value="">Select length</option><option value="short">Short sermon</option><option value="full">Full sermon</option></select></div>
            <div className="space-y-2"><Label className="text-amber-100/90">Video size (bytes, max 5000000000)</Label><Input value={form.videoSizeBytes} onChange={(e) => setForm((f) => ({ ...f, videoSizeBytes: e.target.value }))} inputMode="numeric" className="bg-stone-900/80 border-orange-900/50 text-white" /></div>
            <div className="space-y-2 sm:col-span-2"><Label className="text-amber-100/90">Master video upload</Label><input type="file" accept="video/*" disabled={!!uploading} onChange={(e) => void uploadFile(e.target.files?.[0], "videoSourceUrl")} className="block w-full text-xs text-amber-200/75 file:mr-3 file:rounded-md file:border-0 file:bg-orange-700 file:px-3 file:py-2 file:text-white" /><p className="text-xs text-amber-200/70">Upload one high-quality source. The server creates 480p, 720p Standard, and 1080p Premium files automatically.</p>{form.videoSourceUrl ? <p className="text-xs text-emerald-300">Three quality versions are ready to publish.</p> : null}</div>
          </> : <div className="sm:col-span-2" />}
          <div className="space-y-2">
            <Label className="text-amber-100/90">Preacher</Label>
            <Input
              required
              value={form.preacher}
              onChange={(e) => setForm((f) => ({ ...f, preacher: e.target.value }))}
              className="bg-stone-900/80 border-orange-900/50 text-white"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-amber-100/90">Date (label)</Label>
            <Input
              required
              value={form.dateLabel}
              onChange={(e) => setForm((f) => ({ ...f, dateLabel: e.target.value }))}
              className="bg-stone-900/80 border-orange-900/50 text-white"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-amber-100/90">Series</Label>
            <Input
              value={form.series}
              onChange={(e) => setForm((f) => ({ ...f, series: e.target.value }))}
              className="bg-stone-900/80 border-orange-900/50 text-white"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-amber-100/90">Recorded / captured by</Label>
            <Input
              required
              value={form.postedBy}
              onChange={(e) => setForm((f) => ({ ...f, postedBy: e.target.value }))}
              placeholder="Admin"
              className="bg-stone-900/80 border-orange-900/50 text-white"
            />
          </div>
          {form.mediaType === "audio" ? <div className="space-y-2 sm:col-span-2">
            <Label className="text-amber-100/90">Audio URL</Label>
            <Input
              required={form.mediaType === "audio"}
              value={form.audioUrl}
              onChange={(e) => setForm((f) => ({ ...f, audioUrl: e.target.value }))}
              placeholder="https://…"
              className="bg-stone-900/80 border-orange-900/50 text-white font-mono text-sm"
            />
            <input type="file" accept="audio/*" disabled={!!uploading} onChange={(e) => void uploadFile(e.target.files?.[0], "audioUrl")} className="block w-full text-xs text-amber-200/75 file:mr-3 file:rounded-md file:border-0 file:bg-orange-700 file:px-3 file:py-2 file:text-white" />
          </div> : null}
          <div className="space-y-2">
            <Label className="text-amber-100/90">Duration label</Label>
            <Input
              value={form.durationLabel}
              onChange={(e) => setForm((f) => ({ ...f, durationLabel: e.target.value }))}
              placeholder="52m"
              className="bg-stone-900/80 border-orange-900/50 text-white"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-amber-100/90">File size label</Label>
            <Input
              value={form.fileSizeLabel}
              onChange={(e) => setForm((f) => ({ ...f, fileSizeLabel: e.target.value }))}
              placeholder="38 MB"
              className="bg-stone-900/80 border-orange-900/50 text-white"
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label className="text-amber-100/90">Description</Label>
            <Textarea
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              rows={3}
              className="bg-stone-900/80 border-orange-900/50 text-white"
            />
          </div>
        </div>
        {msg ? <p className="text-sm text-amber-200/90">{msg}</p> : null}
        <Button type="submit" disabled={!!uploading} className="bg-orange-600 hover:bg-orange-500 text-white">
          <Upload className="size-4" />
          {uploading ? "Uploading…" : "Publish sermon"}
        </Button>
      </form>

      <div>
        <h2 className="text-lg font-medium text-white mb-4">Library</h2>
        {loading ? (
          <p className="text-amber-200/80 text-sm">Loading…</p>
        ) : (
          <ul className="space-y-3">
            {rows.map((r) => (
              <li
                key={r.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-orange-900/35 bg-black/20 px-4 py-3"
              >
                <div>
                  <p className="font-medium text-white">{r.title}</p>
                  <p className="text-xs text-amber-200/70">
                    {r.dateLabel} · {r.preacher} · Posted by {r.postedBy} · {r.published ? "published" : "draft"}
                  </p>
                  <p className="text-xs font-mono text-amber-200/60 truncate max-w-xl mt-1">{r.audioUrl}</p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="border-red-900/50 text-red-300 hover:bg-red-950/50"
                  onClick={() => void remove(r.id)}
                >
                  <Trash2 className="size-4" />
                  Delete
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
