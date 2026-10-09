import { useCallback, useEffect, useState } from "react";
import { Pencil, Trash2, Upload, X } from "lucide-react";
import { apiUrl } from "@/lib/apiBase";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import ImageUploadEditor from "./ImageUploadEditor";

type Announcement = { id: string; title: string; message: string; mediaType: "" | "image" | "video"; mediaUrl: string; linkUrl: string; linkLabel: string; ministrySlug: string; published: boolean; publishedAt: string; expiresAt: string | null; sortOrder: number };
type Form = Omit<Announcement, "id">;
const empty: Form = { title: "", message: "", mediaType: "", mediaUrl: "", linkUrl: "", linkLabel: "", ministrySlug: "", published: true, publishedAt: new Date().toISOString().slice(0, 10), expiresAt: null, sortOrder: 0 };

export default function AdminAnnouncements() {
  const [rows, setRows] = useState<Announcement[]>([]); const [form, setForm] = useState<Form>(() => ({ ...empty, ministrySlug: new URLSearchParams(window.location.search).get("ministrySlug") === "disability-empowerment" ? "disability-empowerment" : "" })); const [editing, setEditing] = useState<string | null>(null); const [msg, setMsg] = useState<string | null>(null); const [uploading, setUploading] = useState(false);
  const [ministries, setMinistries] = useState<Array<{ slug: string; name: string }>>([]);
  const load = useCallback(async () => { const response = await fetch(apiUrl("/api/admin/announcements"), { credentials: "include" }); if (!response.ok) throw new Error(); setRows(((await response.json()) as { items: Announcement[] }).items); }, []);
  useEffect(() => { void load().catch(() => setMsg("Could not load announcements.")); }, [load]);
  useEffect(() => { fetch(apiUrl("/api/public/ministries")).then((response) => response.ok ? response.json() : Promise.reject(new Error("ministries"))).then((data: { items: Array<{ slug: string; name: string }> }) => setMinistries(data.items)).catch(() => undefined); }, []);
  const field = (key: keyof Form) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((value) => ({ ...value, [key]: event.target.value }));
  function edit(row: Announcement) { setEditing(row.id); setForm({ ...row, ministrySlug: row.ministrySlug ?? "", publishedAt: row.publishedAt.slice(0, 10), expiresAt: row.expiresAt ? new Date(new Date(row.expiresAt).getTime() - new Date(row.expiresAt).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : null }); setMsg(null); }
  function reset() { setEditing(null); setForm({ ...empty, ministrySlug: new URLSearchParams(window.location.search).get("ministrySlug") === "disability-empowerment" ? "disability-empowerment" : "" }); }
  async function uploadFlyer(file: File) {
    setUploading(true); setMsg(null);
    try {
      const body = new FormData(); body.append("file", file);
      const response = await fetch(apiUrl("/api/admin/news-media-upload"), { method: "POST", credentials: "include", body });
      const result = await response.json().catch(() => ({})) as { url?: string; mediaType?: "image" | "video"; error?: string };
      if (!response.ok || !result.url || !result.mediaType) throw new Error(result.error ?? "Flyer upload failed.");
      setForm((value) => ({ ...value, mediaUrl: result.url!, mediaType: result.mediaType! }));
      setMsg("Flyer uploaded. Save the announcement to keep it.");
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Flyer upload failed.";
      setMsg(message);
      throw cause instanceof Error ? cause : new Error(message);
    } finally {
      setUploading(false);
    }
  }
  async function save(event: React.FormEvent) { event.preventDefault(); const payload = { ...form, expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null }; const response = await fetch(apiUrl(editing ? `/api/admin/announcements/${editing}` : "/api/admin/announcements"), { method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify(payload) }); if (!response.ok) { setMsg(((await response.json().catch(() => ({}))) as { error?: string }).error ?? "Save failed."); return; } reset(); await load(); setMsg("Saved."); }
  async function remove(id: string) { if (!confirm("Delete this announcement?")) return; await fetch(apiUrl(`/api/admin/announcements/${id}`), { method: "DELETE", credentials: "include" }); await load(); }
  return (
    <div className="max-w-5xl space-y-8">
      <div><h1 className="text-3xl font-semibold text-white">Announcements</h1><p className="mt-1 text-sm text-amber-200/75">Keep visitors informed with parish notices and flyers.</p></div>
      <form onSubmit={save} className="space-y-4 rounded-xl border border-orange-900/40 bg-black/25 p-6">
        <h2 className="text-lg font-medium text-white">{editing ? "Edit announcement" : "Add announcement"}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2"><Label className="text-amber-100/90">Title</Label><Input required value={form.title} onChange={field("title")} className="border-orange-900/50 bg-stone-900/80 text-white" /></div>
          <div className="space-y-2"><Label className="text-amber-100/90">Publish date</Label><Input required type="date" value={form.publishedAt} onChange={field("publishedAt")} className="border-orange-900/50 bg-stone-900/80 text-white" /></div>
          <div className="space-y-2"><Label className="text-amber-100/90">Expiry date and time (optional)</Label><Input type="datetime-local" value={form.expiresAt ?? ""} onChange={field("expiresAt")} className="border-orange-900/50 bg-stone-900/80 text-white" /><p className="text-xs text-amber-200/70">The announcement will stop appearing after this time.</p></div>
          <div className="space-y-2">
            <Label className="text-amber-100/90">Ministry tag</Label>
            <select value={form.ministrySlug} onChange={(event) => setForm((value) => ({ ...value, ministrySlug: event.target.value }))} className="h-10 w-full rounded-md border border-orange-900/50 bg-stone-900/80 px-3 text-white">
              <option value="">No ministry tag</option>
              <option value="disability-empowerment">Disability-Inclusive Livelihoods Programme</option>
              {form.ministrySlug === "accessibility-ministries" ? <option value="accessibility-ministries">Accessibility ministries (existing tag)</option> : null}
              {ministries.filter((ministry) => ministry.slug !== "disability-empowerment").map((ministry) => <option key={ministry.slug} value={ministry.slug}>{ministry.name}</option>)}
            </select>
          </div>
          <div className="space-y-2 sm:col-span-2"><Label className="text-amber-100/90">Message</Label><Textarea required value={form.message} onChange={field("message")} rows={4} className="border-orange-900/50 bg-stone-900/80 text-white" /></div>
          <div className="space-y-2 sm:col-span-2"><Label className="text-amber-100/90">Image or flyer</Label><ImageUploadEditor accept="image/*,video/*" disabled={uploading} ariaLabel="Upload announcement image or video" onFileReady={uploadFlyer} className="border-orange-900/50 bg-stone-900/80 text-white file:text-amber-100" />{form.mediaUrl ? <div className="flex items-center justify-between gap-3 text-xs text-amber-200/70"><span className="truncate">Uploaded {form.mediaType}: {form.mediaUrl}</span><Button type="button" variant="ghost" size="sm" onClick={() => setForm((value) => ({ ...value, mediaUrl: "", mediaType: "" }))}><X className="size-4" /></Button></div> : null}</div>
          {(["linkUrl", "linkLabel"] as const).map((key) => <div key={key} className="space-y-2"><Label className="text-amber-100/90">{key === "linkUrl" ? "Link URL" : "Link label"}</Label><Input value={form[key]} onChange={field(key)} className="border-orange-900/50 bg-stone-900/80 text-white" /></div>)}
        </div>
        <label className="flex items-center gap-2 text-sm text-amber-100/90"><input type="checkbox" checked={form.published} onChange={(event) => setForm((value) => ({ ...value, published: event.target.checked }))} /> Published on public site</label>
        {msg ? <p className="text-sm text-amber-200/90">{msg}</p> : null}
        <div className="flex gap-2"><Button type="submit" disabled={uploading} className="bg-orange-600 text-white hover:bg-orange-500"><Upload className="size-4" />{editing ? "Update announcement" : "Publish announcement"}</Button>{editing ? <Button type="button" variant="outline" onClick={reset}>Cancel</Button> : null}</div>
      </form>
      <ul className="space-y-3">{rows.map((row) => <li key={row.id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-orange-900/35 bg-black/20 px-4 py-3"><div><p className="font-medium text-white">{row.title}</p><p className="text-xs text-amber-200/70">{row.publishedAt.slice(0, 10)} · {row.published ? "published" : "draft"}{row.mediaUrl ? " · flyer attached" : ""}{row.ministrySlug ? ` · ${row.ministrySlug}` : ""}</p><p className="mt-1 text-sm text-amber-100/75">{row.message}</p></div><div className="flex gap-2"><Button type="button" variant="outline" size="sm" onClick={() => edit(row)}><Pencil className="size-4" /> Edit</Button><Button type="button" variant="outline" size="sm" className="border-red-900/50 text-red-300" onClick={() => void remove(row.id)}><Trash2 className="size-4" /> Delete</Button></div></li>)}</ul>
    </div>
  );
}
