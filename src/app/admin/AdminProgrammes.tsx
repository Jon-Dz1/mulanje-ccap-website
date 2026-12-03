import { useCallback, useEffect, useRef, useState } from "react";
import { Bold, ExternalLink, Heading2, Heading3, Italic, List, ListOrdered, Pencil, Plus, Trash2, Underline, X } from "lucide-react";
import { Link } from "react-router";
import { apiUrl } from "@/lib/apiBase";
import { Button } from "../components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "../components/ui/tooltip";
import { safeArticleHtml } from "../lib/safeArticleHtml";
import type { ProgrammePageContent } from "../data/programmeDefaults";
import ImageUploadEditor from "./ImageUploadEditor";

type Form = Omit<ProgrammePageContent, "id">;

const STORY_HEADING = "Opportunity grows through community";
const WIDOWS_STORY_HEADING = "Small businesses, shared strength";
const BEEKEEPING_STORY_HEADING = "Hives, honey and shared income";
const APPROACH_HEADING = "How it works";
const empty: Form = {
  slug: "",
  updateTag: "",
  title: "",
  summary: "",
  image: "",
  status: "Active",
  subtitle: "",
  description: [""],
  storyHeading: STORY_HEADING,
  story: [""],
  audience: "",
  approachHeading: APPROACH_HEADING,
  approach: [""],
  photos: [],
  teamIntro: "",
  team: [],
  spotlightText: [],
  showOnHome: false,
  published: true,
  sortOrder: 1,
};

const inputClass = "border-orange-900/50 bg-stone-900/80 text-white";

function nextSortOrder(rows: ProgrammePageContent[]) {
  return rows.reduce((highest, row) => Math.max(highest, Number.isFinite(row.sortOrder) ? row.sortOrder : 0), 0) + 1;
}

function programmeSlug(title: string) {
  return title.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100).replace(/-+$/g, "");
}

function shortCopy(programme: ProgrammePageContent) {
  return programme.summary || programme.description[0] || programme.spotlightText[0] || programme.subtitle || "";
}

export default function AdminProgrammes() {
  const [rows, setRows] = useState<ProgrammePageContent[]>([]);
  const [form, setForm] = useState<Form>({ ...empty });
  const [editing, setEditing] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [slugEditorOpen, setSlugEditorOpen] = useState(false);
  const [slugAuto, setSlugAuto] = useState(true);
  const [titleError, setTitleError] = useState<string | null>(null);
  const storyEditorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (formOpen && storyEditorRef.current) {
      storyEditorRef.current.innerHTML = safeArticleHtml(form.story.join("\n\n"));
    }
  }, [formOpen, editing]);

  const load = useCallback(async () => {
    const response = await fetch(apiUrl("/api/admin/programmes"), { credentials: "include" });
    if (!response.ok) {
      const result = await response.json().catch(() => ({})) as { error?: string };
      throw new Error(result.error ?? `Programme request failed (${response.status}).`);
    }
    const data = await response.json() as { items: ProgrammePageContent[] };
    setRows(data.items);
  }, []);

  useEffect(() => {
    void load().then(() => setLoadError(null)).catch((cause: unknown) => {
      setLoadError(cause instanceof Error ? cause.message : "Could not load programmes.");
    }).finally(() => setLoaded(true));
  }, [load]);

  async function retryLoad() {
    setLoaded(false);
    setLoadError(null);
    try {
      await load();
    } catch (cause) {
      setLoadError(cause instanceof Error ? cause.message : "Could not load programmes.");
    } finally {
      setLoaded(true);
    }
  }

  const field = (key: keyof Omit<Form, "description" | "story" | "approach" | "photos" | "team" | "spotlightText" | "showOnHome" | "published" | "status" | "sortOrder">) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const value = event.target.value;
      setForm((current) => ({
        ...current,
        [key]: value,
        ...(key === "title" && slugAuto ? { slug: programmeSlug(value) } : {}),
      }));
      if (key === "title") setTitleError(null);
    };

  function reset() {
    setEditing(null);
    setForm({ ...empty, description: [""], story: [""], approach: [""] });
    setSlugAuto(true);
    setSlugEditorOpen(false);
    setTitleError(null);
    setMsg(null);
  }

  function closeForm(open: boolean) {
    if (!open && (saving || uploading)) return;
    setFormOpen(open);
    if (!open) reset();
  }

  function addProgramme() {
    reset();
    setForm({ ...empty, sortOrder: nextSortOrder(rows) });
    setFormOpen(true);
  }

  function edit(row: ProgrammePageContent) {
    const { id: _id, ...values } = row;
    const slug = values.slug;
    const description = shortCopy(row);
    setEditing(row.id ?? null);
    setForm({
      ...values,
      summary: description,
      description: [description],
      subtitle: description,
      spotlightText: description ? [description] : [],
      storyHeading: slug === "widows-enterprise-groups"
        ? WIDOWS_STORY_HEADING
        : slug === "beekeeping-training"
          ? BEEKEEPING_STORY_HEADING
          : STORY_HEADING,
      approachHeading: APPROACH_HEADING,
      story: values.story.length ? [values.story.join("\n\n")] : [""],
      approach: values.approach.length ? [...values.approach] : [""],
      team: values.team.map((person) => ({
        ...person,
        contactEmail: person.contactEmail ?? "",
        contactPhone: person.contactPhone ?? "",
        showContactDetails: person.showContactDetails ?? false,
      })),
    });
    setSlugAuto(true);
    setSlugEditorOpen(false);
    setTitleError(null);
    setMsg(null);
    setFormOpen(true);
  }

  function formatStory(command: string, value?: string) {
    const editor = storyEditorRef.current;
    if (!editor) return;
    editor.focus();
    document.execCommand(command, false, value);
    setForm((current) => ({ ...current, story: [editor.innerHTML] }));
  }

  async function uploadImage(file: File, target: { type: "cover" } | { type: "photo" | "team"; index: number } = { type: "cover" }) {
    if (target.type === "cover") {
      if (file.type !== "image/jpeg" && file.type !== "image/png") throw new Error("Choose a JPG or PNG image.");
      if (file.size > 10 * 1024 * 1024) throw new Error("Cover images must be 10 MB or smaller.");
    }
    setUploading(true);
    setMsg(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch(apiUrl("/api/admin/news-media-upload"), { method: "POST", credentials: "include", body });
      const result = await response.json().catch(() => ({})) as { url?: string; mediaType?: string; error?: string };
      if (!response.ok || !result.url || result.mediaType !== "image") throw new Error(result.error ?? "Image upload failed.");
      const imageUrl = result.url;
      setForm((current) => {
        if (target.type === "cover") return { ...current, image: imageUrl };
        if (target.type === "photo") {
          return { ...current, photos: current.photos.map((photo, index) => index === target.index ? { ...photo, src: imageUrl } : photo) };
        }
        return { ...current, team: current.team.map((person, index) => index === target.index ? { ...person, imageUrl } : person) };
      });
      setMsg("Image uploaded. Save the programme to keep it.");
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Image upload failed.";
      setMsg(message);
      throw cause instanceof Error ? cause : new Error(message);
    } finally {
      setUploading(false);
    }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (uploading || saving) return;
    setMsg(null);
    if (!form.title.trim()) {
      setTitleError("Enter a programme title.");
      return;
    }
    setTitleError(null);
    const slug = form.slug.trim();
    const description = form.summary.trim();
    const payload = {
      ...form,
      title: form.title.trim(),
      slug,
      updateTag: form.updateTag.trim() || slug,
      summary: description,
      subtitle: description,
      description: description ? [description] : [],
      spotlightText: description ? [description] : [],
      storyHeading: slug === "widows-enterprise-groups"
        ? WIDOWS_STORY_HEADING
        : slug === "beekeeping-training"
          ? BEEKEEPING_STORY_HEADING
          : STORY_HEADING,
      story: form.story.map((part) => safeArticleHtml(part)).filter(Boolean),
      approachHeading: APPROACH_HEADING,
      approach: form.approach.map((step) => step.trim()).filter(Boolean),
      sortOrder: Number(form.sortOrder),
      photos: form.photos.filter((photo) => photo.src.trim()).map((photo) => ({ ...photo, src: photo.src.trim() })),
      team: form.team.filter((person) => person.role.trim() || person.name.trim() || person.bio.trim() || person.contactEmail?.trim() || person.contactPhone?.trim()).map((person) => ({
        ...person,
        contactEmail: person.contactEmail?.trim() ?? "",
        contactPhone: person.contactPhone?.trim() ?? "",
        showContactDetails: person.showContactDetails ?? false,
      })),
    };
    setSaving(true);
    try {
      const response = await fetch(apiUrl(editing ? `/api/admin/programmes/${editing}` : "/api/admin/programmes"), {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) {
        setMsg(result.error ?? "Programme could not be saved.");
        return;
      }
      setFormOpen(false);
      reset();
      await load();
      setMsg("Programme saved.");
    } catch {
      setMsg("Could not reach the server to save this programme.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(row: ProgrammePageContent) {
    if (!row.id || !confirm("Delete this programme? This cannot be undone.")) return;
    if (row.photos.length) {
      setMsg(`This programme has ${row.photos.length} photo${row.photos.length === 1 ? "" : "s"}. Remove them from the programme first.`);
      return;
    }
    setMsg(null);
    try {
      const response = await fetch(apiUrl(`/api/admin/programmes/${row.id}`), { method: "DELETE", credentials: "include" });
      if (!response.ok) throw new Error("Delete failed.");
      if (editing === row.id) closeForm(false);
      await load();
      setMsg("Programme deleted.");
    } catch {
      setMsg("Could not delete the programme.");
    }
  }

  return (
    <div className="max-w-5xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold text-white">Programmes</h1>
        <Button type="button" onClick={addProgramme}><Plus className="size-4" aria-hidden /> Add programme</Button>
      </header>

      {msg && !formOpen ? <p role="status" className="text-sm text-amber-200/90">{msg}</p> : null}
      {loadError ? <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-red-900/50 bg-red-950/30 p-3 text-sm text-red-200"><span>Could not load programmes: {loadError}</span><Button type="button" variant="outline" size="sm" onClick={() => void retryLoad()}>Retry</Button></div> : null}
      {!loaded ? <p className="text-sm text-amber-200/70">Loading programmes...</p> : loadError ? null : rows.length === 0 ? <p className="rounded-lg border border-orange-900/35 bg-black/20 p-5 text-sm text-stone-400">No programmes yet.</p> : (
        <ul className="divide-y divide-orange-900/40 overflow-hidden rounded-xl border border-orange-900/40 bg-black/20">
          {rows.map((programme) => (
            <li key={programme.id ?? programme.slug} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                {programme.image ? <img src={programme.image.startsWith("/media/") ? apiUrl(programme.image) : programme.image} alt="" className="size-12 shrink-0 rounded-md object-cover" /> : <div aria-hidden className="size-12 shrink-0 rounded-md bg-stone-800" />}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-white">{programme.title}</p>
                  <p className="truncate text-xs text-stone-400">{shortCopy(programme)}</p>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${programme.status === "Active" ? "bg-green-950/70 text-green-300" : programme.status === "Completed" ? "bg-stone-800 text-stone-300" : "bg-amber-950/70 text-amber-200"}`}>
                  {programme.status === "Coming Soon" ? "Coming soon" : programme.status}
                </span>
                {programme.showOnHome ? <span className="shrink-0 rounded-full bg-orange-950/70 px-2.5 py-1 text-xs font-medium text-orange-200">On homepage</span> : null}
                {!programme.published ? <span className="shrink-0 rounded-full bg-stone-800 px-2.5 py-1 text-xs font-medium text-stone-300">Draft</span> : null}
              </div>
              <div className="flex shrink-0 gap-5 sm:gap-2">
                <Tooltip><TooltipTrigger asChild><Button type="button" variant="outline" size="sm" onClick={() => edit(programme)} aria-label={`Edit programme ${programme.title}`}><Pencil className="size-4" /> Edit</Button></TooltipTrigger><TooltipContent>Edit</TooltipContent></Tooltip>
                {programme.published && programme.status !== "Coming Soon" ? <Tooltip><TooltipTrigger asChild><Link to={`/programmes/${programme.slug}`} target="_blank" rel="noreferrer" aria-label={`View ${programme.title} on site`} className="inline-flex size-9 items-center justify-center rounded-md border border-orange-900/50 text-amber-100 transition-colors hover:bg-white/10 hover:text-white"><ExternalLink className="size-4" aria-hidden /></Link></TooltipTrigger><TooltipContent>View on site</TooltipContent></Tooltip> : null}
                <Tooltip><TooltipTrigger asChild><Button type="button" variant="destructiveOutline" size="sm" onClick={() => void remove(programme)} aria-label={`Delete programme ${programme.title}`}><Trash2 className="size-4" /> Delete</Button></TooltipTrigger><TooltipContent>Delete</TooltipContent></Tooltip>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={formOpen} onOpenChange={closeForm}>
        <DialogContent className="admin-modal h-[calc(100dvh-48px)] max-h-[calc(100dvh-48px)] w-[calc(100vw-24px)] overflow-hidden border-orange-900/50 bg-[#21110c] p-4 text-amber-50 sm:max-w-3xl sm:p-6">
          <DialogHeader>
            <DialogTitle className="text-left text-xl text-white">{editing ? "Edit programme" : "Add programme"}</DialogTitle>
            <DialogDescription className="text-left text-amber-100/70">Add the programme details shown on the church website.</DialogDescription>
          </DialogHeader>
          <form noValidate onSubmit={save} className="admin-modal-form">
            <div className="admin-modal-body space-y-5 overscroll-contain pr-2">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="programme-title" className="text-amber-100/90">Title<span className="ml-1 text-red-400" aria-hidden="true">*</span></Label>
                  <Input id="programme-title" required maxLength={200} value={form.title} onChange={field("title")} aria-invalid={Boolean(titleError)} aria-describedby={titleError ? "programme-title-error" : undefined} className={titleError ? `${inputClass} border-red-500` : inputClass} />
                  {titleError ? <p id="programme-title-error" role="alert" className="text-sm text-red-400">{titleError}</p> : null}
                  <div className="flex justify-end"><button type="button" className="text-xs text-amber-200/70 underline hover:text-white" aria-expanded={slugEditorOpen} onClick={() => setSlugEditorOpen((open) => !open)}>{slugEditorOpen ? "Hide link" : "Edit link"}</button></div>
                  {slugEditorOpen ? <div className="space-y-2"><Label htmlFor="programme-slug" className="text-amber-100/90">URL slug</Label><Input id="programme-slug" required pattern="[a-z0-9-]+" maxLength={100} value={form.slug} onChange={(event) => { setSlugAuto(false); setForm((current) => ({ ...current, slug: event.target.value })); }} className={inputClass} /><p className="text-xs text-stone-400">This is the link to the programme page.</p></div> : null}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="programme-status" className="text-amber-100/90">Status</Label>
                  <select id="programme-status" value={form.status} onChange={(event) => setForm((value) => ({ ...value, status: event.target.value as Form["status"] }))} className="h-10 w-full rounded-md border border-orange-900/50 bg-stone-900/80 px-3 text-white">
                    <option value="Active">Active</option><option value="Coming Soon">Coming soon</option><option value="Completed">Completed</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2"><Label className="text-amber-100/90">Display order</Label><span className="text-[11px] text-stone-400">1 = first</span></div>
                  <Input type="number" step="1" value={form.sortOrder} onChange={(event) => setForm((value) => ({ ...value, sortOrder: Number(event.target.value) }))} className={inputClass} />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label className="text-amber-100/90">Cover image</Label>
                  <ImageUploadEditor accept="image/jpeg,image/png" disabled={uploading || saving} ariaLabel="Upload programme cover image" onFileReady={(file) => uploadImage(file)} className={`${inputClass} file:text-amber-100`} />
                  <p className="text-xs text-stone-400">JPG or PNG, max 10 MB. Smaller images load faster on phones.</p>
                  {form.image ? <div className="flex items-center gap-3"><img src={form.image.startsWith("/media/") ? apiUrl(form.image) : form.image} alt="Programme cover preview" className="h-20 w-32 rounded-md object-cover" /><Button type="button" variant="ghost" size="sm" onClick={() => setForm((value) => ({ ...value, image: "" }))} aria-label="Remove programme cover image"><X className="size-4" /> Remove</Button></div> : null}
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="programme-short-description" className="text-amber-100/90">Short description</Label>
                  <Textarea id="programme-short-description" maxLength={160} value={form.summary} onChange={field("summary")} rows={2} className={inputClass} />
                  <p className="text-right text-xs text-stone-400">{form.summary.length}/160</p>
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label id="programme-story-label" htmlFor="programme-story" className="text-amber-100/90">Full story</Label>
                  <div className="flex flex-wrap gap-1 rounded-t-md border border-orange-900/50 bg-stone-950/80 p-2" role="toolbar" aria-label="Story formatting">
                    <Button type="button" variant="outline" size="sm" title="Bold" aria-label="Bold" onMouseDown={(event) => event.preventDefault()} onClick={() => formatStory("bold")}><Bold className="size-4" aria-hidden /></Button>
                    <Button type="button" variant="outline" size="sm" title="Italic" aria-label="Italic" onMouseDown={(event) => event.preventDefault()} onClick={() => formatStory("italic")}><Italic className="size-4" aria-hidden /></Button>
                    <Button type="button" variant="outline" size="sm" title="Underline" aria-label="Underline" onMouseDown={(event) => event.preventDefault()} onClick={() => formatStory("underline")}><Underline className="size-4" aria-hidden /></Button>
                    <Button type="button" variant="outline" size="sm" title="Heading 2" aria-label="Heading 2" onMouseDown={(event) => event.preventDefault()} onClick={() => formatStory("formatBlock", "h2")}><Heading2 className="size-4" aria-hidden /></Button>
                    <Button type="button" variant="outline" size="sm" title="Heading 3" aria-label="Heading 3" onMouseDown={(event) => event.preventDefault()} onClick={() => formatStory("formatBlock", "h3")}><Heading3 className="size-4" aria-hidden /></Button>
                    <Button type="button" variant="outline" size="sm" title="Bulleted list" aria-label="Bulleted list" onMouseDown={(event) => event.preventDefault()} onClick={() => formatStory("insertUnorderedList")}><List className="size-4" aria-hidden /></Button>
                    <Button type="button" variant="outline" size="sm" title="Numbered list" aria-label="Numbered list" onMouseDown={(event) => event.preventDefault()} onClick={() => formatStory("insertOrderedList")}><ListOrdered className="size-4" aria-hidden /></Button>
                  </div>
                  <div
                    id="programme-story"
                    ref={storyEditorRef}
                    contentEditable
                    role="textbox"
                    aria-labelledby="programme-story-label"
                    aria-multiline="true"
                    onInput={(event) => setForm((value) => ({ ...value, story: [event.currentTarget.innerHTML] }))}
                    onPaste={(event) => {
                      event.preventDefault();
                      const clipboardHtml = event.clipboardData.getData("text/html");
                      const clipboardText = event.clipboardData.getData("text/plain");
                      const editor = storyEditorRef.current;
                      if (!editor) return;
                      editor.focus();
                      document.execCommand("insertHTML", false, safeArticleHtml(clipboardHtml || clipboardText));
                      setForm((value) => ({ ...value, story: [editor.innerHTML] }));
                    }}
                    className={`${inputClass} min-h-48 rounded-md rounded-t-none border p-3 text-sm leading-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 [&_div]:mb-2 [&_h2]:mb-2 [&_h2]:mt-4 [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:mb-2 [&_h3]:mt-3 [&_h3]:text-lg [&_h3]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_ol_li]:list-decimal [&_ol]:my-2 [&_ol]:pl-5 [&_p]:mb-2 [&_ul]:my-2 [&_ul]:pl-5`}
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="programme-audience" className="text-amber-100/90">Who it helps</Label>
                  <Textarea id="programme-audience" value={form.audience} onChange={field("audience")} rows={3} className={inputClass} />
                </div>
              </div>

              <section className="space-y-3 border-t border-orange-900/40 pt-5">
                <div className="flex items-center justify-between gap-3"><h3 className="font-medium text-white">How it works</h3><Button type="button" variant="outline" disabled={form.approach.length >= 20} onClick={() => setForm((value) => ({ ...value, approach: [...value.approach, ""] }))}><Plus className="mr-2 size-4" />Add step</Button></div>
                {form.approach.map((step, index) => <div key={index} className="flex items-start gap-2"><div className="flex-1 space-y-1"><Label htmlFor={`programme-step-${index}`} className="text-xs text-amber-200/70">Step {index + 1}</Label><Textarea id={`programme-step-${index}`} value={step} onChange={(event) => setForm((value) => ({ ...value, approach: value.approach.map((item, i) => i === index ? event.target.value : item) }))} rows={2} className={inputClass} /></div><Button type="button" variant="ghost" size="icon" disabled={form.approach.length === 1} aria-label={`Remove step ${index + 1}`} onClick={() => setForm((value) => ({ ...value, approach: value.approach.filter((_, i) => i !== index) }))}><X className="size-4" /></Button></div>)}
              </section>

              <section className="space-y-4 border-t border-orange-900/40 pt-5">
                <div className="flex items-center justify-between gap-4"><div><h3 className="font-medium text-white">Photos</h3>{form.photos.length === 0 ? <p className="mt-1 text-sm text-amber-200/70">No photos yet.</p> : null}</div><Button type="button" variant="outline" disabled={uploading || saving || form.photos.length >= 30} onClick={() => setForm((value) => ({ ...value, photos: [...value.photos, { src: "", alt: "" }] }))}><Plus className="mr-2 size-4" />Add photo</Button></div>
                {form.photos.map((photo, index) => <div key={index} className="grid items-start gap-3 rounded-lg border border-orange-900/40 bg-black/20 p-3 sm:grid-cols-[5rem_minmax(0,1fr)_auto]">
                  {photo.src ? <img src={photo.src.startsWith("/media/") ? apiUrl(photo.src) : photo.src} alt={photo.alt || `Programme photo ${index + 1}`} className="size-20 rounded-md object-cover" /> : <div className="flex size-20 items-center justify-center rounded-md bg-stone-800 text-xs text-stone-400">Photo</div>}
                  <div className="space-y-2"><ImageUploadEditor accept="image/jpeg,image/png,image/gif,image/webp" disabled={uploading || saving} ariaLabel={`Upload programme photo ${index + 1}`} onFileReady={(file) => uploadImage(file, { type: "photo", index })} className={inputClass} /><Input aria-label={`Photo ${index + 1} description`} value={photo.alt} onChange={(event) => setForm((value) => ({ ...value, photos: value.photos.map((item, i) => i === index ? { ...item, alt: event.target.value } : item) }))} placeholder="Photo description" className={inputClass} /></div>
                  <Button type="button" variant="ghost" size="icon" disabled={uploading || saving} aria-label={`Remove photo ${index + 1}`} onClick={() => setForm((value) => ({ ...value, photos: value.photos.filter((_, i) => i !== index) }))}><X className="size-4" /></Button>
                </div>)}
              </section>

              <section className="space-y-4 border-t border-orange-900/40 pt-5">
                <div className="flex items-center justify-between gap-4"><h3 className="font-medium text-white">Team <span className="text-sm font-normal text-stone-400">(optional)</span></h3><Button type="button" variant="outline" disabled={uploading || saving || form.team.length >= 30} onClick={() => setForm((value) => ({ ...value, team: [...value.team, { role: "", name: "", imageUrl: "", bio: "", contactEmail: "", contactPhone: "", showContactDetails: false }] }))}><Plus className="mr-2 size-4" />Add team member</Button></div>
                {form.team.map((person, index) => <div key={index} className="space-y-3 rounded-lg border border-orange-900/40 p-4">
                  <div className="flex items-center justify-between"><h4 className="text-sm font-medium text-white">Team member {index + 1}</h4><Button type="button" variant="ghost" size="icon" disabled={uploading || saving} aria-label={`Remove team member ${index + 1}`} onClick={() => setForm((value) => ({ ...value, team: value.team.filter((_, i) => i !== index) }))}><Trash2 className="size-4" /></Button></div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input aria-label="Team role" value={person.role} onChange={(event) => setForm((value) => ({ ...value, team: value.team.map((item, i) => i === index ? { ...item, role: event.target.value } : item) }))} placeholder="Role" className={inputClass} />
                    <Input aria-label="Team member name" value={person.name} onChange={(event) => setForm((value) => ({ ...value, team: value.team.map((item, i) => i === index ? { ...item, name: event.target.value } : item) }))} placeholder="Name" className={inputClass} />
                    <div className="space-y-2">{person.imageUrl ? <div className="flex items-center gap-2"><img src={person.imageUrl.startsWith("/media/") ? apiUrl(person.imageUrl) : person.imageUrl} alt={`${person.name || "Team member"} portrait preview`} className="size-14 rounded-full object-cover" /><Button type="button" variant="ghost" size="sm" onClick={() => setForm((value) => ({ ...value, team: value.team.map((item, i) => i === index ? { ...item, imageUrl: "" } : item) }))} aria-label={`Remove portrait for team member ${index + 1}`}><X className="size-4" /> Remove</Button></div> : null}<ImageUploadEditor accept="image/jpeg,image/png,image/gif,image/webp" disabled={uploading || saving} ariaLabel={`Upload portrait for team member ${index + 1}`} onFileReady={(file) => uploadImage(file, { type: "team", index })} className={inputClass} /></div>
                    <Textarea aria-label="Team member description" value={person.bio} onChange={(event) => setForm((value) => ({ ...value, team: value.team.map((item, i) => i === index ? { ...item, bio: event.target.value } : item) }))} placeholder="Responsibilities or biography" rows={2} className={inputClass} />
                    <Input aria-label="Team member contact email" type="email" value={person.contactEmail ?? ""} onChange={(event) => setForm((value) => ({ ...value, team: value.team.map((item, i) => i === index ? { ...item, contactEmail: event.target.value } : item) }))} placeholder="Contact email (optional)" className={inputClass} />
                    <Input aria-label="Team member contact phone" type="tel" inputMode="tel" value={person.contactPhone ?? ""} onChange={(event) => setForm((value) => ({ ...value, team: value.team.map((item, i) => i === index ? { ...item, contactPhone: event.target.value } : item) }))} placeholder="Contact phone (optional)" className={inputClass} />
                    <label className="flex items-start gap-2 text-sm text-amber-100/90 sm:col-span-2">
                      <input type="checkbox" checked={person.showContactDetails ?? false} onChange={(event) => setForm((value) => ({ ...value, team: value.team.map((item, i) => i === index ? { ...item, showContactDetails: event.target.checked } : item) }))} className="mt-1 accent-orange-500" />
                      <span>Show contact details on the public site</span>
                    </label>
                  </div>
                </div>)}
              </section>
              <label className="flex items-center gap-2 text-sm text-amber-100/90"><input type="checkbox" checked={form.showOnHome} onChange={(event) => setForm((value) => ({ ...value, showOnHome: event.target.checked }))} /> Show on homepage</label>
              {msg ? <p role="alert" className="text-sm text-red-300">{msg}</p> : null}
            </div>
            <DialogFooter className="admin-modal-footer shrink-0 border-t border-orange-900/40 bg-[#21110c] pt-4">
              <Button type="button" variant="outline" onClick={() => closeForm(false)} disabled={saving || uploading}>Cancel</Button>
              <select aria-label="Programme publication status" value={form.published ? "published" : "draft"} disabled={saving || uploading} onChange={(event) => setForm((current) => ({ ...current, published: event.target.value === "published" }))} className="h-9 rounded-md border border-orange-900/50 bg-stone-900 px-3 text-sm text-white disabled:opacity-50">
                <option value="draft">Save as draft</option><option value="published">Publish now</option>
              </select>
              <Button type="submit" disabled={saving || uploading}>{saving ? "Saving…" : form.published ? editing ? "Update programme" : "Publish programme" : "Save as draft"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
