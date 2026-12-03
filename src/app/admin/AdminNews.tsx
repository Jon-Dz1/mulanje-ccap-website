import { useCallback, useEffect, useRef, useState } from "react";
import { Bold, Heading2, Heading3, ImagePlus, Italic, Link as LinkIcon, List, ListOrdered, Music2, Pencil, Trash2, Underline, Upload, Video, X } from "lucide-react";
import { apiUrl } from "@/lib/apiBase";
import { safeArticleHtml } from "../lib/safeArticleHtml";
import { formatLeaderName } from "../data/leadership";
import type { ProgrammePageContent } from "../data/programmeDefaults";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "../components/ui/dialog";
import ImageUploadEditor from "./ImageUploadEditor";

type InlineMedia = { id?: string; url: string; mediaType: "image" | "video" | "audio"; caption: string; afterParagraph?: number; posterUrl?: string };

type News = { id: string; title: string; slug: string; authorName: string; authorRole: string; authorImageUrl: string; publishedBy: string; excerpt: string; content: string; imageUrl: string; imageAlt: string; mediaType: "" | "image" | "video"; mediaUrl: string; inlineMedia: string; tags: string; serviceTitle: string; serviceDate: string; serviceWhatToBring: string; serviceLocation: string; ministrySlug: string; published: boolean; publishedAt: string; sortOrder: number };
type Form = Omit<News, "id" | "publishedBy">;
const empty: Form = { title: "", slug: "", authorName: "", authorRole: "", authorImageUrl: "", excerpt: "", content: "", imageUrl: "", imageAlt: "", mediaType: "", mediaUrl: "", inlineMedia: "[]", tags: "", serviceTitle: "", serviceDate: "", serviceWhatToBring: "", serviceLocation: "", ministrySlug: "", published: true, publishedAt: new Date().toISOString().slice(0, 10), sortOrder: 0 };

function articleSlug(title: string): string {
  const slug = title.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 120).replace(/-+$/g, "");
  return slug || "article";
}

function requestedProgrammeTag(): string {
  const tag = new URLSearchParams(window.location.search).get("ministrySlug") ?? "";
  return /^[a-z0-9-]+$/.test(tag) ? tag : "";
}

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
  const [form, setForm] = useState<Form>(() => ({ ...empty, ministrySlug: requestedProgrammeTag() }));
  const [editing, setEditing] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [programmes, setProgrammes] = useState<ProgrammePageContent[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const discardBaselineRef = useRef<string | null>(null);
  const [slugEditorOpen, setSlugEditorOpen] = useState(false);
  const [slugAuto, setSlugAuto] = useState(true);
  const [search, setSearch] = useState("");
  const [sectionFilter, setSectionFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">("all");
  const [page, setPage] = useState(1);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<"title" | "slug" | "publishedAt" | "content", string>>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const mediaInputRefs = useRef<Record<InlineMedia["mediaType"], HTMLInputElement | null>>({
    image: null,
    video: null,
    audio: null,
  });
  const contentSelectionRef = useRef<Range | null>(null);
  const [insertMenuOpen, setInsertMenuOpen] = useState(false);
  const noticeTimerRef = useRef<number | null>(null);

  const load = useCallback(async () => {
    const response = await fetch(apiUrl("/api/admin/news"), { credentials: "include" });
    if (!response.ok) throw new Error();
    setRows(((await response.json()) as { items: News[] }).items);
  }, []);
  useEffect(() => { void load().catch(() => setMsg("Could not load news.")); }, [load]);
  useEffect(() => {
    fetch(apiUrl("/api/admin/programmes"), { credentials: "include" })
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("programmes")))
      .then((data: { items: ProgrammePageContent[] }) => setProgrammes(data.items))
      .catch(() => setMsg("Could not load project tags for news."));
  }, []);
  useEffect(() => () => {
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
  }, []);
  useEffect(() => {
    if (formOpen && contentRef.current) contentRef.current.innerHTML = safeArticleHtml(form.content);
  }, [formOpen, editing]);

  const field = (key: keyof Form) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const value = event.target.value;
    setForm((current) => ({
      ...current,
      [key]: value,
      ...(key === "title" && slugAuto ? { slug: articleSlug(value) } : {}),
    }));
    if (key === "title" || key === "slug" || key === "publishedAt" || key === "content") {
      setFieldErrors((current) => ({ ...current, [key]: undefined }));
    }
  };
  function edit(row: News) {
    setEditing(row.id);
    const { publishedBy: _publishedBy, ...article } = row;
    const nextForm = { ...article, ministrySlug: row.ministrySlug, publishedAt: row.publishedAt.slice(0, 10), inlineMedia: row.inlineMedia || "[]", tags: parseTags(row.tags || "[]").join(", ") };
    setForm(nextForm);
    setSlugAuto(false);
    setSlugEditorOpen(false);
    discardBaselineRef.current = JSON.stringify(nextForm);
    setMsg(null);
    setNotice(null);
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    setFormOpen(true);
  }
  function reset() {
    const nextForm = { ...empty, ministrySlug: requestedProgrammeTag() };
    setEditing(null);
    setForm(nextForm);
    setSlugAuto(true);
    setSlugEditorOpen(false);
    discardBaselineRef.current = JSON.stringify(nextForm);
    setInsertMenuOpen(false);
    setFieldErrors({});
    contentSelectionRef.current = null;
  }
  function closeForm() {
    if (saving) return;
    if (discardBaselineRef.current !== null && JSON.stringify(form) !== discardBaselineRef.current && !window.confirm("Discard changes?")) return;
    setFormOpen(false);
    reset();
    setMsg(null);
  }
  function showNotice(message: string) {
    setNotice(message);
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setNotice(null), 4000);
  }
  function addArticle() {
    reset();
    setMsg(null);
    setNotice(null);
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    setFormOpen(true);
  }

  function rememberContentSelection(editor: HTMLDivElement) {
    const selection = window.getSelection();
    if (selection?.rangeCount && editor.contains(selection.anchorNode)) {
      contentSelectionRef.current = selection.getRangeAt(0).cloneRange();
    }
  }

  function insertInlineMedia(item: InlineMedia) {
    const marker = `[[media:${item.id}]]`;
    const editor = contentRef.current;
    if (!editor) return;
    editor.focus();
    const selection = window.getSelection();
    const range = contentSelectionRef.current;
    if (selection && range && editor.contains(range.startContainer)) {
      const insertion = range.cloneRange();
      insertion.deleteContents();
      const markerNode = document.createTextNode(marker);
      insertion.insertNode(markerNode);
      insertion.setStartAfter(markerNode);
      insertion.collapse(true);
      selection.removeAllRanges();
      selection.addRange(insertion);
      contentSelectionRef.current = insertion.cloneRange();
    } else {
      const paragraph = document.createElement("p");
      paragraph.textContent = marker;
      editor.append(paragraph);
      const cursor = document.createRange();
      cursor.selectNodeContents(paragraph);
      cursor.collapse(false);
      contentSelectionRef.current = cursor;
    }
    setForm((value) => ({ ...value, content: editor.innerHTML }));
  }

  function formatContent(command: string, value?: string) {
    const editor = contentRef.current;
    if (!editor) return;
    editor.focus();
    document.execCommand(command, false, value);
    setForm((current) => ({ ...current, content: editor.innerHTML }));
  }

  async function upload(file: File, inline: boolean, authorPortrait = false, inlineType?: InlineMedia["mediaType"]) {
    if (!inline && !authorPortrait && file.type.startsWith("image/") && file.size > 10 * 1024 * 1024) {
      setMsg("Cover images must be 10 MB or smaller.");
      return;
    }
    setUploading(true); setMsg(null);
    try {
      const body = new FormData(); body.append("file", file);
      const response = await fetch(apiUrl("/api/admin/news-media-upload"), { method: "POST", credentials: "include", body });
      const result = await response.json().catch(() => ({})) as { url?: string; thumbUrl?: string; posterUrl?: string; mediaType?: "image" | "video" | "audio"; error?: string };
      if (!response.ok || !result.url || !result.mediaType) throw new Error(result.error ?? "Upload failed.");
      if (authorPortrait && result.mediaType !== "image") throw new Error("Author photos must be image files.");
      if (inline && inlineType && result.mediaType !== inlineType) throw new Error(`Choose a ${inlineType} file.`);
      const uploadedUrl = result.url;
      const uploadedType = result.mediaType;
      if (inline) {
        const item = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, url: uploadedUrl, mediaType: uploadedType, caption: "", ...(uploadedType === "video" && result.posterUrl ? { posterUrl: result.posterUrl } : {}) } satisfies InlineMedia;
        setForm((value) => ({ ...value, inlineMedia: JSON.stringify([...parseMedia(value.inlineMedia), item]) }));
        insertInlineMedia(item);
      } else if (authorPortrait) {
        setForm((value) => ({ ...value, authorImageUrl: result.thumbUrl || uploadedUrl }));
      } else {
        if (uploadedType === "audio") throw new Error("Audio can only be inserted in the article content.");
        setForm((value) => ({ ...value, mediaUrl: uploadedUrl, mediaType: uploadedType, imageUrl: uploadedType === "image" ? result.thumbUrl || uploadedUrl : uploadedType === "video" ? result.posterUrl || "" : "", imageAlt: uploadedType === "image" ? value.imageAlt : "" }));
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

  function openMediaPicker(mediaType: InlineMedia["mediaType"]) {
    mediaInputRefs.current[mediaType]?.click();
    setInsertMenuOpen(false);
  }

  function removeInline(index: number) {
    const items = parseMedia(form.inlineMedia); const [removed] = items.splice(index, 1);
    setForm((value) => ({ ...value, content: removed?.id ? value.content.replace(new RegExp(`\\n?\\n?\\[\\[media:${removed.id}\\]\\]\\n?\\n?`, "g"), "\n\n") : value.content, inlineMedia: JSON.stringify(items) }));
  }
  async function save(event: React.FormEvent) {
    event.preventDefault();
    const errors: typeof fieldErrors = {};
    if (!form.title.trim()) errors.title = "Enter an article title.";
    if (!form.slug.trim()) errors.slug = "Enter an article slug.";
    if (!form.publishedAt.trim()) errors.publishedAt = "Choose a publish date.";
    if (!form.content.replace(/<[^>]*>/g, "").trim()) errors.content = "Enter the article content.";
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      setMsg("Please complete the required fields.");
      return;
    }
    setSaving(true); setMsg(null);
    try {
      const tags = [...new Set(form.tags.split(",").map((tag) => tag.trim().toLowerCase()).filter(Boolean))];
      const response = await fetch(apiUrl(editing ? `/api/admin/news/${editing}` : "/api/admin/news"), { method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ ...form, content: safeArticleHtml(form.content), tags: JSON.stringify(tags) }) });
      const result = await response.json().catch(() => ({})) as { error?: string; details?: { fieldErrors?: Record<string, string[]> } };
      if (!response.ok) { setMsg(result.error ?? "News could not be published. Check the fields and try again."); return; }
      reset();
      await load();
      setFormOpen(false);
      showNotice("News article saved successfully.");
    } catch { setMsg("Could not reach the server. Please make sure the admin server is running and try again."); }
    finally { setSaving(false); }
  }
  async function remove(id: string) {
    if (!confirm("Delete this article? This cannot be undone.")) return;
    setMsg(null);
    try {
      const response = await fetch(apiUrl(`/api/admin/news/${id}`), { method: "DELETE", credentials: "include" });
      if (!response.ok) throw new Error("Could not delete the article.");
      await load();
      showNotice("Article deleted.");
    } catch (error) {
      setMsg(error instanceof Error ? error.message : "Could not delete the article.");
    }
  }
  const inlineItems = parseMedia(form.inlineMedia);
  const filteredRows = rows.filter((row) => {
    const query = search.trim().toLocaleLowerCase();
    const matchesSearch = !query || [row.title, row.slug, row.authorName, row.excerpt].some((value) => value.toLocaleLowerCase().includes(query));
    const matchesSection = sectionFilter === "all" || row.ministrySlug === sectionFilter;
    const matchesStatus = statusFilter === "all" || row.published === (statusFilter === "published");
    return matchesSearch && matchesSection && matchesStatus;
  });
  const pageSize = 10;
  const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const visibleRows = filteredRows.slice((page - 1) * pageSize, page * pageSize);
  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  return <div className="max-w-5xl space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-4">
      <h1 className="text-3xl font-semibold text-white">News</h1>
      <Button type="button" onClick={addArticle}><Upload className="size-4" aria-hidden /> + Add news article</Button>
    </header>
    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(12rem,0.7fr)_minmax(9rem,0.45fr)]">
      <Input aria-label="Search news articles" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search articles…" className="border-orange-900/50 bg-stone-900/80 text-white" />
      <select aria-label="Filter by news section" value={sectionFilter} onChange={(event) => { setSectionFilter(event.target.value); setPage(1); }} className="h-10 w-full rounded-md border border-orange-900/50 bg-stone-900/80 px-3 text-white">
        <option value="all">All sections</option>
        <option value="">General church news</option>
        {programmes.map((programme) => <option key={programme.updateTag} value={programme.updateTag}>{programme.title}</option>)}
        {rows.some((row) => row.ministrySlug === "accessibility-ministries") ? <option value="accessibility-ministries">Accessibility Ministries (legacy)</option> : null}
      </select>
      <select aria-label="Filter by publication status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value as typeof statusFilter); setPage(1); }} className="h-10 w-full rounded-md border border-orange-900/50 bg-stone-900/80 px-3 text-white">
        <option value="all">All statuses</option>
        <option value="published">Published</option>
        <option value="draft">Draft</option>
      </select>
    </div>
    {notice ? <p className="text-sm text-green-400" role="status">{notice}</p> : null}
    {msg ? <p className="text-sm text-red-300" role="alert">{msg}</p> : null}
    {visibleRows.length ? (
      <ul className="divide-y divide-orange-900/40 overflow-hidden rounded-xl border border-orange-900/40 bg-black/20">
        {visibleRows.map((row) => {
          const thumbnail = row.mediaType === "image" ? row.mediaUrl || row.imageUrl : row.imageUrl;
          const sectionName = row.ministrySlug
            ? programmes.find((programme) => programme.updateTag === row.ministrySlug)?.title
              ?? (row.ministrySlug === "accessibility-ministries" ? "Accessibility Ministries" : row.ministrySlug)
            : "General church news";
          return (
            <li key={row.id} className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 sm:grid-cols-[4rem_minmax(0,1fr)_auto_auto_auto] sm:gap-4">
              <div className="relative flex size-14 items-center justify-center rounded-md bg-orange-950/70 text-orange-200/60" aria-hidden>
                <ImagePlus className="size-5" />
                {thumbnail ? <img src={thumbnail} alt="" className="absolute inset-0 size-14 rounded-md bg-stone-900 object-cover" loading="lazy" onError={(event) => { event.currentTarget.style.display = "none"; }} /> : null}
              </div>
              <div className="min-w-0">
                <p className="truncate font-medium text-white">{row.title}</p>
                <p className="truncate text-xs text-stone-400">By {row.authorName ? formatLeaderName(row.authorName, row.authorRole) : "—"} · {sectionName}</p>
              </div>
              <span className={`hidden rounded-full px-2.5 py-1 text-xs font-medium sm:inline-flex ${row.published ? "bg-green-950/70 text-green-300" : "bg-stone-800 text-stone-300"}`}>
                {row.published ? "Published" : "Draft"}
              </span>
              <time className="hidden whitespace-nowrap text-sm text-stone-300 sm:block" dateTime={row.publishedAt}>
                {new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(row.publishedAt))}
              </time>
              <div className="col-span-3 flex justify-end gap-2 sm:col-span-1">
                <Button type="button" variant="outline" size="sm" onClick={() => edit(row)}><Pencil className="size-4" /> Edit</Button>
                <Button type="button" variant="destructiveOutline" size="sm" onClick={() => void remove(row.id)}><Trash2 className="size-4" /> Delete</Button>
              </div>
              <div className="col-start-2 text-xs text-stone-400 sm:hidden">
                <span className={row.published ? "text-green-300" : "text-stone-300"}>{row.published ? "Published" : "Draft"}</span>
                {" · "}
                {new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(row.publishedAt))}
              </div>
            </li>
          );
        })}
      </ul>
    ) : <p className="rounded-lg border border-orange-900/35 bg-black/20 p-5 text-sm text-stone-400">No articles match these filters.</p>}
    {filteredRows.length > 0 ? (
      <nav className="flex items-center justify-between gap-4 text-sm text-stone-400" aria-label="News article pages">
        <span>Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filteredRows.length)} of {filteredRows.length}</span>
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" className="border-orange-800 bg-transparent text-amber-100 hover:bg-white/10 hover:text-white disabled:opacity-40 disabled:text-stone-500" disabled={page === 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
          <span className="flex items-center px-2 text-stone-300">Page {page} of {pageCount}</span>
          <Button type="button" variant="outline" size="sm" className="border-orange-800 bg-transparent text-amber-100 hover:bg-white/10 hover:text-white disabled:opacity-40 disabled:text-stone-500" disabled={page >= pageCount} onClick={() => setPage((value) => value + 1)}>Next</Button>
        </div>
      </nav>
    ) : null}
    <Dialog open={formOpen} onOpenChange={(open) => {
      if (open) setFormOpen(true);
      else closeForm();
    }}>
      <DialogContent
        className="news-editor-dialog box-border flex h-[calc(100dvh-16px)] max-h-[calc(100dvh-16px)] w-[calc(100vw-24px)] max-w-[900px] min-w-0 flex-col overflow-hidden border-orange-900/50 bg-[#21110c] text-amber-50"
        style={{ height: "calc(100dvh - 16px)", maxHeight: "calc(100dvh - 16px)" }}
      >
        <DialogHeader>
          <DialogTitle className="text-left text-xl text-white">{editing ? "Edit news article" : "Add news article"}</DialogTitle>
        </DialogHeader>
    <form onSubmit={save} noValidate className="news-editor-form flex min-h-0 min-w-0 w-full flex-1 flex-col overflow-hidden">
      <div className="news-editor-body min-h-0 min-w-0 w-full flex-1 space-y-5 overscroll-contain pr-2">
      <div className="space-y-2">
        <Label htmlFor="news-title" className="text-amber-100/90">Title<span className="ml-1 text-red-400" aria-hidden="true">*</span></Label>
        <Input id="news-title" required aria-invalid={Boolean(fieldErrors.title)} value={form.title} onChange={field("title")} className="border-orange-900/50 bg-stone-900/80 text-white" />
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-400">
          <span>Link: /news/{form.slug}</span>
          <button type="button" className="text-amber-200 underline underline-offset-2 hover:text-white" aria-expanded={slugEditorOpen} onClick={() => setSlugEditorOpen((open) => !open)}>
            {slugEditorOpen ? "Hide link" : "Edit link"}
          </button>
        </div>
        {slugEditorOpen ? (
          <div className="space-y-2">
            <Label htmlFor="news-slug" className="text-amber-100/90">Article link</Label>
            <Input id="news-slug" aria-invalid={Boolean(fieldErrors.slug)} value={form.slug} onChange={(event) => {
              setSlugAuto(false);
              field("slug")(event);
            }} className="border-orange-900/50 bg-stone-900/80 text-white" />
            {fieldErrors.slug ? <p className="text-sm text-red-400" role="alert">{fieldErrors.slug}</p> : null}
          </div>
        ) : null}
        {fieldErrors.title ? <p className="text-sm text-red-400" role="alert">{fieldErrors.title}</p> : null}
      </div>
      <details className="rounded-lg border border-orange-900/40 bg-black/20 p-4">
        <summary className="cursor-pointer font-medium text-amber-100">Author details (optional)</summary>
        <div className="mt-4 grid min-w-0 gap-4 sm:grid-cols-2">
          <div className="space-y-2"><Label htmlFor="news-authorName" className="text-amber-100/90">Author name</Label><Input id="news-authorName" value={form.authorName} onChange={field("authorName")} className="border-orange-900/50 bg-stone-900/80 text-white" /></div>
          <div className="space-y-2"><Label htmlFor="news-authorRole" className="text-amber-100/90">Author role</Label><Input id="news-authorRole" value={form.authorRole} onChange={field("authorRole")} placeholder="e.g. Women's Ministry / Choir Contributor" className="border-orange-900/50 bg-stone-900/80 text-white" /></div>
          <div className="space-y-2 sm:col-span-2"><Label className="text-amber-100/90">Author photo</Label><ImageUploadEditor accept="image/*" disabled={uploading} ariaLabel="Upload author photo" onFileReady={(file) => upload(file, false, true)} className="bg-stone-900/80 border-orange-900/50 text-white file:text-amber-100" />{form.authorImageUrl ? <div className="flex items-center gap-3"><img src={form.authorImageUrl} alt="Author portrait preview" className="size-12 rounded-full object-cover" /><span className="text-xs text-amber-200/70">Author photo uploaded</span><Button type="button" variant="ghost" size="sm" onClick={() => setForm((value) => ({ ...value, authorImageUrl: "" }))}><X className="size-4" aria-hidden /> Remove</Button></div> : null}</div>
        </div>
      </details>
      <div className="grid min-w-0 gap-4 sm:grid-cols-2 [&>*]:min-w-0">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="news-published-at" className="text-amber-100/90">Publish date<span className="ml-1 text-red-400" aria-hidden="true">*</span></Label>
            {form.publishedAt ? <span className="text-xs text-stone-300">{new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${form.publishedAt.slice(0, 10)}T12:00:00Z`))}</span> : null}
          </div>
          <Input id="news-published-at" required type="date" aria-invalid={Boolean(fieldErrors.publishedAt)} value={form.publishedAt} onChange={field("publishedAt")} className="border-orange-900/50 bg-stone-900/80 text-white" />
          {fieldErrors.publishedAt ? <p className="text-sm text-red-400" role="alert">{fieldErrors.publishedAt}</p> : null}
        </div>
        <div className="space-y-2"><Label className="text-amber-100/90">News section</Label><select value={form.ministrySlug} onChange={(event) => setForm((value) => ({ ...value, ministrySlug: event.target.value }))} className="h-10 w-full rounded-md border border-orange-900/50 bg-stone-900/80 px-3 text-white"><option value="">General church news</option>{programmes.map((programme) => <option key={programme.updateTag} value={programme.updateTag}>{programme.title}</option>)}{form.ministrySlug === "accessibility-ministries" ? <option value="accessibility-ministries">Accessibility Ministries (legacy)</option> : null}</select></div>
        <details className="space-y-2 rounded-lg border border-orange-900/40 bg-black/20 p-4 sm:col-span-2">
          <summary className="cursor-pointer font-medium text-amber-100">More options</summary>
          <div className="mt-4 space-y-2"><Label htmlFor="news-tags" className="text-amber-100/90">Story tags</Label><Input id="news-tags" value={form.tags} onChange={field("tags")} placeholder="worship, youth, outreach" className="bg-stone-900/80 border-orange-900/50 text-white" /></div>
        </details>
        <div className="space-y-2">
          <Label className="text-amber-100/90">Cover image or video</Label>
          <ImageUploadEditor accept="image/*,video/*" disabled={uploading} ariaLabel="Upload news cover image or video" onFileReady={(file) => upload(file, false)} className="border-orange-900/50 bg-stone-900/80 text-white file:text-amber-100" />
          {(form.mediaUrl || form.imageUrl) && (form.mediaType === "image" || !form.mediaType) ? (
            <img src={form.mediaUrl || form.imageUrl} alt={form.imageAlt || "Cover image preview"} className="max-h-48 w-full rounded-md border border-orange-900/40 object-cover" />
          ) : form.mediaUrl && form.mediaType === "video" ? (
            <video src={form.mediaUrl} poster={form.imageUrl || undefined} controls preload="none" className="max-h-48 w-full rounded-md border border-orange-900/40 bg-black object-contain" />
          ) : null}
          <p className="text-xs text-stone-400">Cover images must be 10 MB or smaller (optimized automatically).</p>
          {form.mediaType === "image" || form.imageUrl ? (
            <div className="space-y-2">
              <Label htmlFor="news-image-alt" className="text-amber-100/90">Describe the image (optional)</Label>
              <Input id="news-image-alt" maxLength={500} value={form.imageAlt} onChange={field("imageAlt")} placeholder="Briefly describe the image for screen readers" className="border-orange-900/50 bg-stone-900/80 text-white" />
            </div>
          ) : null}
          {form.mediaUrl || form.imageUrl ? <Button type="button" variant="destructiveOutline" size="sm" onClick={() => setForm((value) => ({ ...value, mediaUrl: "", mediaType: "", imageUrl: "", imageAlt: "" }))}><X className="size-4" aria-hidden /> Remove cover media</Button> : null}
        </div>
        <div className="sm:col-span-2 space-y-2">
          <div className="flex items-center justify-between gap-3"><Label htmlFor="news-excerpt" className="text-amber-100/90">Excerpt</Label><span className="text-xs text-stone-400">{form.excerpt.length} / 160</span></div>
          <Textarea id="news-excerpt" maxLength={160} value={form.excerpt} onChange={field("excerpt")} rows={2} className="border-orange-900/50 bg-stone-900/80 text-white" />
        </div>
        <div className="sm:col-span-2 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Label htmlFor="news-article-content" className="text-amber-100/90">Article content<span className="ml-1 text-red-400" aria-hidden="true">*</span></Label>
          </div>
          {(["image", "video", "audio"] as const).map((mediaType) => (
            <input
              key={mediaType}
              ref={(input) => { mediaInputRefs.current[mediaType] = input; }}
              type="file"
              accept={mediaType === "image" ? "image/*" : mediaType === "video" ? "video/*" : "audio/*,.mp3,.m4a,.wav,.ogg"}
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = "";
                if (file) void upload(file, true, false, mediaType).catch(() => undefined);
              }}
            />
          ))}
          {insertMenuOpen ? (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-orange-900/50 bg-black/40 p-3" role="dialog" aria-label="Insert media into article">
              <span className="mr-1 text-sm text-stone-300">Insert at cursor:</span>
              <Button type="button" variant="outline" size="sm" disabled={uploading} onMouseDown={(event) => event.preventDefault()} onClick={() => openMediaPicker("image")}><ImagePlus className="size-4" aria-hidden /> Image</Button>
              <Button type="button" variant="outline" size="sm" disabled={uploading} onMouseDown={(event) => event.preventDefault()} onClick={() => openMediaPicker("audio")}><Music2 className="size-4" aria-hidden /> Voice / audio</Button>
              <Button type="button" variant="outline" size="sm" disabled={uploading} onMouseDown={(event) => event.preventDefault()} onClick={() => openMediaPicker("video")}><Video className="size-4" aria-hidden /> Video</Button>
              <Button type="button" variant="ghost" size="sm" aria-label="Close insert media menu" onClick={() => setInsertMenuOpen(false)}><X className="size-4" aria-hidden /></Button>
            </div>
          ) : null}
          <div className="flex min-w-0 max-w-full flex-wrap gap-1 rounded-t-md border border-orange-900/50 bg-stone-950/80 p-2" role="toolbar" aria-label="Article formatting">
            <Button type="button" variant="outline" size="sm" title="Bold" aria-label="Bold" onMouseDown={(event) => event.preventDefault()} onClick={() => formatContent("bold")}><Bold className="size-4" aria-hidden /></Button>
            <Button type="button" variant="outline" size="sm" title="Italic" aria-label="Italic" onMouseDown={(event) => event.preventDefault()} onClick={() => formatContent("italic")}><Italic className="size-4" aria-hidden /></Button>
            <Button type="button" variant="outline" size="sm" title="Underline" aria-label="Underline" onMouseDown={(event) => event.preventDefault()} onClick={() => formatContent("underline")}><Underline className="size-4" aria-hidden /></Button>
            <Button type="button" variant="outline" size="sm" title="Heading 2" aria-label="Heading 2" onMouseDown={(event) => event.preventDefault()} onClick={() => formatContent("formatBlock", "h2")}><Heading2 className="size-4" aria-hidden /></Button>
            <Button type="button" variant="outline" size="sm" title="Heading 3" aria-label="Heading 3" onMouseDown={(event) => event.preventDefault()} onClick={() => formatContent("formatBlock", "h3")}><Heading3 className="size-4" aria-hidden /></Button>
            <Button type="button" variant="outline" size="sm" title="Bulleted list" aria-label="Bulleted list" onMouseDown={(event) => event.preventDefault()} onClick={() => formatContent("insertUnorderedList")}><List className="size-4" aria-hidden /></Button>
            <Button type="button" variant="outline" size="sm" title="Numbered list" aria-label="Numbered list" onMouseDown={(event) => event.preventDefault()} onClick={() => formatContent("insertOrderedList")}><ListOrdered className="size-4" aria-hidden /></Button>
            <Button type="button" variant="outline" size="sm" title="Insert link" aria-label="Insert link" onMouseDown={(event) => event.preventDefault()} onClick={() => {
              const url = window.prompt("Enter the link URL");
              if (url) formatContent("createLink", url);
            }}><LinkIcon className="size-4" aria-hidden /></Button>
            <Button type="button" variant="outline" size="sm" disabled={uploading} onMouseDown={(event) => {
              if (contentRef.current) rememberContentSelection(contentRef.current);
              event.preventDefault();
            }} onClick={() => setInsertMenuOpen((open) => !open)}><ImagePlus className="size-4" aria-hidden /> Insert media</Button>
          </div>
          <div
            id="news-article-content"
            ref={contentRef}
            role="textbox"
            aria-label="Article content"
            aria-multiline="true"
            aria-required="true"
            aria-invalid={Boolean(fieldErrors.content)}
            contentEditable
            suppressContentEditableWarning
            onInput={(event) => {
              const value = event.currentTarget.innerHTML;
              setForm((current) => ({ ...current, content: value }));
              if (value.replace(/<[^>]*>/g, "").trim()) setFieldErrors((current) => ({ ...current, content: undefined }));
            }}
            onKeyUp={(event) => rememberContentSelection(event.currentTarget)}
            onMouseUp={(event) => rememberContentSelection(event.currentTarget)}
            onContextMenu={(event) => {
              rememberContentSelection(event.currentTarget);
              event.preventDefault();
              setInsertMenuOpen(true);
            }}
            onDoubleClick={(event) => {
              rememberContentSelection(event.currentTarget);
              setInsertMenuOpen(true);
            }}
            className={`editor min-h-[300px] min-w-0 w-full max-w-full overflow-x-hidden break-words rounded-b-md border bg-stone-900/80 p-3 text-white outline-none focus-visible:ring-2 focus-visible:ring-orange-500 [overflow-wrap:anywhere] [&_a]:text-amber-300 [&_h2]:my-3 [&_h2]:text-2xl [&_h2]:font-bold [&_h3]:my-2 [&_h3]:text-xl [&_h3]:font-semibold [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-2 [&_ul]:list-disc [&_ul]:pl-6 ${fieldErrors.content ? "border-red-500" : "border-orange-900/50"}`}
          />
          {fieldErrors.content ? <p className="text-sm text-red-400" role="alert">{fieldErrors.content}</p> : null}
          {inlineItems.length > 0 ? (
            <ul className="flex flex-wrap gap-2" aria-label="Inserted article media">
              {inlineItems.map((item, index) => (
                <li key={`${item.id ?? item.url}-${index}`}>
                  <Button type="button" variant="outline" size="sm" disabled={uploading} onClick={() => removeInline(index)}>
                    <X className="size-3.5" aria-hidden /> Remove {item.mediaType}
                  </Button>
                </li>
              ))}
            </ul>
          ) : null}
          <p className="text-xs text-stone-400">Place the cursor where media should appear, then double-click, right-click, or use Insert media.</p>
        </div>
      </div>
      <section className="space-y-4 border-t border-orange-900/40 pt-5">
        <div><h3 className="font-medium text-white">Related service or event details</h3></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2"><Label className="text-amber-100/90">Service or event name</Label><Input value={form.serviceTitle} onChange={field("serviceTitle")} placeholder="e.g. Harvest Thanksgiving Service" className="bg-stone-900/80 border-orange-900/50 text-white" /></div>
          <div className="space-y-2"><Label className="text-amber-100/90">Date or schedule</Label><Input value={form.serviceDate} onChange={field("serviceDate")} placeholder="YYYY-MM-DD for confirmed date, or add schedule details" className="bg-stone-900/80 border-orange-900/50 text-white" /></div>
          <div className="space-y-2"><Label className="text-amber-100/90">What to bring or how to participate</Label><Textarea value={form.serviceWhatToBring} onChange={field("serviceWhatToBring")} rows={2} className="bg-stone-900/80 border-orange-900/50 text-white" /></div>
          <div className="space-y-2"><Label className="text-amber-100/90">Where</Label><Input value={form.serviceLocation} onChange={field("serviceLocation")} placeholder="e.g. Mulanje Mission CCAP" className="bg-stone-900/80 border-orange-900/50 text-white" /></div>
        </div>
      </section>
      {msg ? <p className="text-sm text-red-300" role="alert">{msg}</p> : null}
      </div>
      <DialogFooter className="sticky bottom-0 shrink-0 border-t border-orange-900/40 bg-[#21110c] pt-4">
        <Button type="button" variant="outline" className="border-white/25 bg-transparent text-stone-200 hover:bg-white/10 hover:text-white" disabled={saving} onClick={closeForm}>Cancel</Button>
        <select aria-label="Article status" value={form.published ? "published" : "draft"} disabled={saving} onChange={(event) => setForm((value) => ({ ...value, published: event.target.value === "published" }))} className="h-9 rounded-md border border-orange-900/50 bg-stone-900 px-3 text-sm text-white disabled:opacity-50">
          <option value="draft">Draft</option>
          <option value="published">Published</option>
        </select>
        <Button type="submit" disabled={uploading || saving}><Upload className="size-4" />{saving ? "Saving..." : form.published ? editing ? "Update article" : "Publish article" : "Save draft"}</Button>
      </DialogFooter>
    </form>
      </DialogContent>
    </Dialog>
  </div>;
}
