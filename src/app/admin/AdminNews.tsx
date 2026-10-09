import { useCallback, useEffect, useRef, useState } from "react";
import { Pencil, Trash2, Upload, X } from "lucide-react";
import { apiUrl } from "@/lib/apiBase";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import ImageUploadEditor from "./ImageUploadEditor";

type InlineMedia = { id?: string; url: string; mediaType: "image" | "video"; caption: string; afterParagraph?: number };
type News = { id: string; title: string; slug: string; authorName: string; authorRole: string; authorImageUrl: string; publishedBy: string; excerpt: string; content: string; imageUrl: string; mediaType: "" | "image" | "video"; mediaUrl: string; inlineMedia: string; tags: string; serviceTitle: string; serviceDate: string; serviceWhatToBring: string; serviceLocation: string; ministrySlug: string; published: boolean; publishedAt: string; sortOrder: number };
type Form = Omit<News, "id">;
const empty: Form = { title: "", slug: "", authorName: "", authorRole: "", authorImageUrl: "", publishedBy: "", excerpt: "", content: "", imageUrl: "", mediaType: "", mediaUrl: "", inlineMedia: "[]", tags: "", serviceTitle: "", serviceDate: "", serviceWhatToBring: "", serviceLocation: "", ministrySlug: "", published: true, publishedAt: new Date().toISOString().slice(0, 10), sortOrder: 0 };

function parseMedia(value: string): InlineMedia[] {
  try { const parsed = JSON.parse(value) as unknown; return Array.isArray(parsed) ? parsed as InlineMedia[] : []; } catch { return []; }
}

function parseTags(value: string): string[] {
  try {
    const parsed = JSON.parse(value) as unknown;
    if (Array.isArray(parsed)) return parsed.filter((tag): tag is string => typeof tag === "string");
  } catch {
    return value.split(",").map((tag) => tag.trim()).filter(Boolean);
  }
  return [];
}

export default function AdminNews() {
  const [rows, setRows] = useState<News[]>([]);
  const [form, setForm] = useState<Form>(() => ({ ...empty, ministrySlug: new URLSearchParams(window.location.search).get("ministrySlug") === "disability-empowerment" ? "disability-empowerment" : "" }));
  const [editing, setEditing] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const contentRef = useRef<HTMLTextAreaElement>(null);

  const load = useCallback(async () => {
    const response = await fetch(apiUrl("/api/admin/news"), { credentials: "include" });
    if (!response.ok) throw new Error();
    setRows(((await response.json()) as { items: News[] }).items);
  }, []);
  useEffect(() => { void load().catch(() => setMsg("Could not load news.")); }, [load]);

  const field = (key: keyof Form) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((value) => ({ ...value, [key]: event.target.value }));
  function edit(row: News) { setEditing(row.id); setForm({ ...row, ministrySlug: row.ministrySlug === "disability-empowerment" || row.ministrySlug === "accessibility-ministries" ? "disability-empowerment" : "", publishedAt: row.publishedAt.slice(0, 10), inlineMedia: row.inlineMedia || "[]", tags: parseTags(row.tags || "[]").join(", ") }); setMsg(null); }
  function reset() { setEditing(null); setForm({ ...empty, ministrySlug: new URLSearchParams(window.location.search).get("ministrySlug") === "disability-empowerment" ? "disability-empowerment" : "" }); }

  function insertInlineMedia(item: InlineMedia) {
    const marker = `[[media:${item.id}]]`;
    const textarea = contentRef.current;
    const start = textarea?.selectionStart ?? form.content.length;
    const end = textarea?.selectionEnd ?? start;
    const content = `${form.content.slice(0, start)}${start > 0 ? "\n\n" : ""}${marker}${end < form.content.length ? "\n\n" : ""}${form.content.slice(end)}`;
    setForm((value) => ({ ...value, content }));
  }

  async function upload(file: File, inline: boolean, authorPortrait = false) {
    setUploading(true); setMsg(null);
    try {
      const body = new FormData(); body.append("file", file);
      const response = await fetch(apiUrl("/api/admin/news-media-upload"), { method: "POST", credentials: "include", body });
      const result = await response.json().catch(() => ({})) as { url?: string; mediaType?: "image" | "video"; error?: string };
      if (!response.ok || !result.url || !result.mediaType) throw new Error(result.error ?? "Upload failed.");
      if (authorPortrait && result.mediaType !== "image") throw new Error("Author photos must be image files.");
      const uploadedUrl = result.url;
      const uploadedType = result.mediaType;
      if (inline) {
        const item = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, url: uploadedUrl, mediaType: uploadedType, caption: "" } satisfies InlineMedia;
        const items = [...parseMedia(form.inlineMedia), item];
        setForm((value) => ({ ...value, inlineMedia: JSON.stringify(items) }));
        insertInlineMedia(item);
      } else if (authorPortrait) {
        setForm((value) => ({ ...value, authorImageUrl: uploadedUrl }));
      } else {
        setForm((value) => ({ ...value, mediaUrl: uploadedUrl, mediaType: uploadedType, imageUrl: uploadedType === "image" ? uploadedUrl : "" }));
      }
      setMsg("Media uploaded. Save the article to keep it.");
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Upload failed.";
      setMsg(message);
      throw cause instanceof Error ? cause : new Error(message);
    } finally {
      setUploading(false);
    }
  }

  function removeInline(index: number) {
    const items = parseMedia(form.inlineMedia); const [removed] = items.splice(index, 1);
    setForm((value) => ({ ...value, content: removed?.id ? value.content.replace(new RegExp(`\\n?\\n?\\[\\[media:${removed.id}\\]\\]\\n?\\n?`, "g"), "\n\n") : value.content, inlineMedia: JSON.stringify(items) }));
  }
  async function save(event: React.FormEvent) {
    event.preventDefault();
    const missing = (["title", "slug", "authorName", "publishedBy", "content", "publishedAt"] as const).find((key) => !form[key].trim());
    if (missing) { setMsg(`Please enter ${missing === "authorName" ? "the author name" : missing === "publishedBy" ? "the published by name" : missing}.`); return; }
    setSaving(true); setMsg(null);
    try {
      const tags = [...new Set(form.tags.split(",").map((tag) => tag.trim().toLowerCase()).filter(Boolean))];
      const response = await fetch(apiUrl(editing ? `/api/admin/news/${editing}` : "/api/admin/news"), { method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ ...form, tags: JSON.stringify(tags) }) });
      const result = await response.json().catch(() => ({})) as { error?: string; details?: { fieldErrors?: Record<string, string[]> } };
      if (!response.ok) { setMsg(result.error ?? "News could not be published. Check the fields and try again."); return; }
      reset(); await load(); setMsg("News article published successfully.");
    } catch { setMsg("Could not reach the server. Please make sure the admin server is running and try again."); }
    finally { setSaving(false); }
  }
  async function remove(id: string) { if (!confirm("Delete this news article?")) return; await fetch(apiUrl(`/api/admin/news/${id}`), { method: "DELETE", credentials: "include" }); await load(); }
  const inlineItems = parseMedia(form.inlineMedia);

  return <div className="max-w-5xl space-y-8">
    <div><h1 className="text-3xl font-semibold text-white">News</h1><p className="text-sm text-amber-200/75 mt-1">Publish news with an author, publisher, cover media, and media inside the article.</p></div>
    <form onSubmit={save} noValidate className="rounded-xl border border-orange-900/40 bg-black/25 p-6 space-y-5">
      <h2 className="text-lg font-medium text-white">{editing ? "Edit news article" : "Add news article"}</h2>
      <div className="grid sm:grid-cols-2 gap-4">
        {(["title", "slug", "authorName", "authorRole", "publishedBy"] as const).map((key) => <div key={key} className="space-y-2"><Label className="text-amber-100/90">{key === "authorName" ? "Author name" : key === "authorRole" ? "Author role" : key === "publishedBy" ? "Published by" : key[0].toUpperCase() + key.slice(1)}</Label><Input required={key !== "authorRole"} value={form[key]} onChange={field(key)} placeholder={key === "authorRole" ? "e.g. Women's Ministry / Choir Contributor" : undefined} className="bg-stone-900/80 border-orange-900/50 text-white" /></div>)}
        <div className="space-y-2"><Label className="text-amber-100/90">Author photo (optional)</Label><ImageUploadEditor accept="image/*" disabled={uploading} ariaLabel="Upload author photo" onFileReady={(file) => upload(file, false, true)} className="bg-stone-900/80 border-orange-900/50 text-white file:text-amber-100" />{form.authorImageUrl ? <div className="flex items-center gap-3"><img src={form.authorImageUrl} alt="Author portrait preview" className="size-12 rounded-full object-cover" /><span className="text-xs text-amber-200/70">Author photo uploaded</span><Button type="button" variant="ghost" size="sm" onClick={() => setForm((value) => ({ ...value, authorImageUrl: "" }))}><X className="size-4" aria-hidden /> Remove</Button></div> : <p className="text-xs text-amber-200/70">Upload a portrait when one is available.</p>}</div>
        <div className="space-y-2"><Label className="text-amber-100/90">Publish date</Label><Input required type="date" value={form.publishedAt} onChange={field("publishedAt")} className="bg-stone-900/80 border-orange-900/50 text-white" /></div>
        <div className="space-y-2"><Label className="text-amber-100/90">News section</Label><select value={form.ministrySlug === "disability-empowerment" || form.ministrySlug === "accessibility-ministries" ? "disability-empowerment" : ""} onChange={(event) => setForm((value) => ({ ...value, ministrySlug: event.target.value }))} className="h-10 w-full rounded-md border border-orange-900/50 bg-stone-900/80 px-3 text-white"><option value="">General church news</option><option value="disability-empowerment">Disability programme news</option></select><p className="text-xs text-amber-200/70">General news appears on Home and the News page. Disability programme news appears only on that programme page.</p></div>
        <div className="space-y-2"><Label className="text-amber-100/90">Story tags</Label><Input value={form.tags} onChange={field("tags")} placeholder="worship, youth, outreach" className="bg-stone-900/80 border-orange-900/50 text-white" /><p className="text-xs text-amber-200/70">Separate tags with commas. Worship and youth tags link the article to that ministry and show related tagged stories.</p></div>
        <div className="space-y-2"><Label className="text-amber-100/90">Cover image or video</Label><ImageUploadEditor accept="image/*,video/*" disabled={uploading} ariaLabel="Upload news cover image or video" onFileReady={(file) => upload(file, false)} className="bg-stone-900/80 border-orange-900/50 text-white file:text-amber-100" />{form.mediaUrl ? <p className="text-xs text-amber-200/70">Uploaded {form.mediaType}: {form.mediaUrl}</p> : null}</div>
        <div className="sm:col-span-2 space-y-2"><Label className="text-amber-100/90">Excerpt</Label><Textarea value={form.excerpt} onChange={field("excerpt")} rows={2} className="bg-stone-900/80 border-orange-900/50 text-white" /></div>
        <div className="sm:col-span-2 space-y-2"><Label className="text-amber-100/90">Article content</Label><Textarea ref={contentRef} required value={form.content} onChange={field("content")} rows={10} className="bg-stone-900/80 border-orange-900/50 text-white" /><p className="text-xs text-amber-200/70">Place your cursor anywhere in the text, then upload an image to insert it there.</p></div>
      </div>
      <section className="space-y-4 border-t border-orange-900/40 pt-5">
        <div><h3 className="font-medium text-white">Related service or event details</h3><p className="text-xs text-amber-200/70">Enter the details that apply to this story. Any details you add appear in a highlighted box after the article introduction.</p></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2"><Label className="text-amber-100/90">Service or event name</Label><Input value={form.serviceTitle} onChange={field("serviceTitle")} placeholder="e.g. Harvest Thanksgiving Service" className="bg-stone-900/80 border-orange-900/50 text-white" /></div>
          <div className="space-y-2"><Label className="text-amber-100/90">Date or schedule</Label><Input value={form.serviceDate} onChange={field("serviceDate")} placeholder="YYYY-MM-DD for confirmed date, or add schedule details" className="bg-stone-900/80 border-orange-900/50 text-white" /><p className="text-xs text-amber-200/70">A countdown appears only for a confirmed date entered as YYYY-MM-DD.</p></div>
          <div className="space-y-2"><Label className="text-amber-100/90">What to bring or how to participate</Label><Textarea value={form.serviceWhatToBring} onChange={field("serviceWhatToBring")} rows={2} className="bg-stone-900/80 border-orange-900/50 text-white" /></div>
          <div className="space-y-2"><Label className="text-amber-100/90">Where</Label><Input value={form.serviceLocation} onChange={field("serviceLocation")} placeholder="e.g. Mulanje Mission CCAP Church" className="bg-stone-900/80 border-orange-900/50 text-white" /></div>
        </div>
      </section>
      <div className="space-y-3 border-t border-orange-900/40 pt-5"><div><h3 className="font-medium text-white">Insert images in article</h3><p className="text-xs text-amber-200/70">Upload as many images as you need. Each image is inserted at the current cursor position in the article.</p></div><ImageUploadEditor accept="image/*" disabled={uploading} ariaLabel="Upload image to insert in article" onFileReady={(file) => upload(file, true)} className="bg-stone-900/80 border-orange-900/50 text-white file:text-amber-100" />{inlineItems.length > 0 ? <ul className="space-y-2">{inlineItems.map((item, index) => <li key={`${item.url}-${index}`} className="flex items-center justify-between gap-3 rounded-md border border-orange-900/40 px-3 py-2 text-sm text-amber-100/80"><span className="truncate">{item.mediaType} · inserted in article</span><Button type="button" variant="ghost" size="sm" onClick={() => removeInline(index)}><X className="size-4" /></Button></li>)}</ul> : <p className="text-xs text-amber-200/60">No inline images added.</p>}</div>
      <label className="flex items-center gap-2 text-sm text-amber-100/90"><input type="checkbox" checked={form.published} onChange={(event) => setForm((value) => ({ ...value, published: event.target.checked }))} /> Published on public site</label>
      {msg ? <p className="text-sm text-amber-200/90">{msg}</p> : null}
      <div className="flex gap-2"><Button type="submit" disabled={uploading || saving} className="bg-orange-600 hover:bg-orange-500 text-white"><Upload className="size-4" />{saving ? "Publishing..." : editing ? "Update article" : "Publish article"}</Button>{editing ? <Button type="button" variant="outline" onClick={reset}>Cancel</Button> : null}</div>
    </form>
    <ul className="space-y-3">{rows.map((row) => <li key={row.id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-orange-900/35 bg-black/20 px-4 py-3"><div><p className="font-medium text-white">{row.title}</p><p className="text-xs text-amber-200/70">By {row.authorName || "—"} · published by {row.publishedBy || "—"} · {row.publishedAt.slice(0, 10)} · {row.published ? "published" : "draft"} · {row.ministrySlug === "disability-empowerment" || row.ministrySlug === "accessibility-ministries" ? "Disability programme news" : "General church news"}</p><p className="text-sm text-amber-100/75 mt-1">{row.excerpt || row.content}</p></div><div className="flex gap-2"><Button type="button" variant="outline" size="sm" onClick={() => edit(row)}><Pencil className="size-4" /> Edit</Button><Button type="button" variant="outline" size="sm" className="border-red-900/50 text-red-300" onClick={() => void remove(row.id)}><Trash2 className="size-4" /> Delete</Button></div></li>)}</ul>
  </div>;
}
