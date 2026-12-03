import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { ImagePlus, Pencil, Plus, Trash2, Upload, X } from "lucide-react";
import { apiUrl } from "@/lib/apiBase";
import { getAnnouncementKeyMessage } from "../lib/announcementSummary";
import type { ProgrammePageContent } from "../data/programmeDefaults";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "../components/ui/dialog";
import ImageUploadEditor from "./ImageUploadEditor";

type Announcement = {
  id: string;
  title: string;
  shortMessage: string;
  eventDate: string | null;
  message: string;
  mediaType: "" | "image" | "video";
  mediaUrl: string;
  linkUrl: string;
  linkLabel: string;
  ministrySlug: string;
  published: boolean;
  publishedAt: string;
  expiresAt: string | null;
  sortOrder: number;
};
type Form = Omit<Announcement, "id" | "eventDate"> & { eventDate: string };
type StatusFilter = "all" | "live" | "draft" | "expired";

const empty: Form = {
  title: "",
  shortMessage: "",
  eventDate: "",
  message: "",
  mediaType: "",
  mediaUrl: "",
  linkUrl: "",
  linkLabel: "",
  ministrySlug: "",
  published: true,
  publishedAt: new Date().toISOString().slice(0, 10),
  expiresAt: null,
  sortOrder: 0,
};

function requestedProgrammeTag(): string {
  const tag = new URLSearchParams(window.location.search).get("ministrySlug") ?? "";
  return /^[a-z0-9-]+$/.test(tag) ? tag : "";
}

function formatLocalDateTimeInput(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function announcementStatus(row: Announcement, now: number): Exclude<StatusFilter, "all"> {
  if (row.expiresAt && new Date(row.expiresAt).getTime() <= now) return "expired";
  if (row.published && new Date(row.publishedAt).getTime() <= now) return "live";
  return "draft";
}

function statusStyle(status: Exclude<StatusFilter, "all">): string {
  if (status === "live") return "bg-green-950/70 text-green-300";
  if (status === "expired") return "bg-stone-700 text-stone-300";
  return "bg-stone-800 text-stone-300";
}

export default function AdminAnnouncements() {
  const [rows, setRows] = useState<Announcement[]>([]);
  const [form, setForm] = useState<Form>(() => ({ ...empty, ministrySlug: requestedProgrammeTag() }));
  const [editing, setEditing] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [ministries, setMinistries] = useState<Array<{ slug: string; name: string }>>([]);
  const [programmes, setProgrammes] = useState<ProgrammePageContent[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const load = useCallback(async () => {
    const response = await fetch(apiUrl("/api/admin/announcements"), { credentials: "include" });
    if (!response.ok) throw new Error();
    setRows(((await response.json()) as { items: Announcement[] }).items);
  }, []);

  useEffect(() => {
    void load().catch(() => setMsg("Could not load announcements."));
  }, [load]);

  useEffect(() => {
    fetch(apiUrl("/api/public/ministries"))
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("ministries")))
      .then((data: { items: Array<{ slug: string; name: string }> }) => setMinistries(data.items))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    fetch(apiUrl("/api/admin/programmes"), { credentials: "include" })
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("programmes")))
      .then((data: { items: ProgrammePageContent[] }) => setProgrammes(data.items))
      .catch(() => setMsg("Could not load project tags for announcements."));
  }, []);

  const field = (key: keyof Form) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((value) => ({ ...value, [key]: event.target.value }));
  };

  function reset() {
    setEditing(null);
    setForm({ ...empty, ministrySlug: requestedProgrammeTag() });
    setMsg(null);
  }

  function openAddForm() {
    reset();
    setFormOpen(true);
  }

  function closeForm() {
    if (saving) return;
    setFormOpen(false);
    reset();
  }

  function edit(row: Announcement) {
    setEditing(row.id);
    setForm({
      ...row,
      shortMessage: row.shortMessage || getAnnouncementKeyMessage(row.message, row.title),
      eventDate: row.eventDate ? new Date(row.eventDate).toISOString().slice(0, 10) : "",
      ministrySlug: row.ministrySlug ?? "",
      publishedAt: row.publishedAt.slice(0, 10),
      expiresAt: formatLocalDateTimeInput(row.expiresAt),
    });
    setMsg(null);
    setFormOpen(true);
  }

  async function uploadFlyer(file: File) {
    setUploading(true);
    setMsg(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch(apiUrl("/api/admin/news-media-upload"), {
        method: "POST",
        credentials: "include",
        body,
      });
      const result = await response.json().catch(() => ({})) as {
        url?: string;
        thumbUrl?: string;
        mediaType?: "image" | "video";
        error?: string;
      };
      if (!response.ok || !result.url || !result.mediaType) {
        throw new Error(result.error ?? "Flyer upload failed.");
      }
      setForm((value) => ({ ...value, mediaUrl: result.mediaType === "image" ? result.thumbUrl || result.url! : result.url!, mediaType: result.mediaType! }));
      setMsg("Flyer uploaded. Save the notice to keep it.");
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Flyer upload failed.";
      setMsg(message);
      throw cause instanceof Error ? cause : new Error(message);
    } finally {
      setUploading(false);
    }
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const payload = {
        ...form,
        eventDate: form.eventDate ? new Date(`${form.eventDate}T00:00:00.000Z`).toISOString() : null,
        expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
      };
      const response = await fetch(apiUrl(editing ? `/api/admin/announcements/${editing}` : "/api/admin/announcements"), {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        setMsg(((await response.json().catch(() => ({}))) as { error?: string }).error ?? "Save failed.");
        return;
      }
      setFormOpen(false);
      reset();
      try {
        await load();
        setMsg("Saved.");
      } catch {
        setMsg("Notice saved, but the list could not be refreshed.");
      }
    } catch {
      setMsg("Could not save the notice.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this notice? This cannot be undone.")) return;
    try {
      const response = await fetch(apiUrl(`/api/admin/announcements/${id}`), {
        method: "DELETE",
        credentials: "include",
      });
      if (!response.ok) throw new Error();
      try {
        await load();
        setMsg("Notice deleted.");
      } catch {
        setMsg("Notice deleted, but the list could not be refreshed.");
      }
    } catch {
      setMsg("Could not delete the notice.");
    }
  }

  const query = search.trim().toLocaleLowerCase();
  const now = Date.now();
  const visibleRows = rows.filter((row) => {
    const matchesSearch = !query || [row.title, row.shortMessage, row.message]
      .some((value) => value.toLocaleLowerCase().includes(query));
    const matchesStatus = statusFilter === "all" || announcementStatus(row, now) === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="max-w-5xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold text-white">Notices</h1>
        <Button type="button" onClick={openAddForm}><Plus className="size-4" aria-hidden /> Add notice</Button>
      </header>

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(10rem,0.4fr)]">
        <Input
          aria-label="Search notices"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search notices…"
          className="border-orange-900/50 bg-stone-900/80 text-white"
        />
        <select
          aria-label="Filter by notice status"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
          className="h-10 w-full rounded-md border border-orange-900/50 bg-stone-900/80 px-3 text-white"
        >
          <option value="all">All statuses</option>
          <option value="live">Live</option>
          <option value="draft">Draft</option>
          <option value="expired">Expired</option>
        </select>
      </div>

      {msg ? <p className="text-sm text-amber-200/90" role="status">{msg}</p> : null}

      {visibleRows.length ? (
        <ul className="divide-y divide-orange-900/40 overflow-hidden rounded-xl border border-orange-900/40 bg-black/20">
          {visibleRows.map((row) => {
            const status = announcementStatus(row, now);
            const thumbnail = row.mediaType === "image" ? row.mediaUrl : "";
            return (
              <li key={row.id} className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 sm:grid-cols-[4rem_minmax(0,1fr)_auto_auto_auto] sm:gap-4">
                <div className="relative flex size-14 items-center justify-center rounded-md bg-orange-950/70 text-orange-200/60" aria-hidden>
                  <ImagePlus className="size-5" />
                  {thumbnail ? (
                    <img
                      src={thumbnail}
                      alt=""
                      className="absolute inset-0 size-14 rounded-md bg-stone-900 object-cover"
                      loading="lazy"
                      onError={(event) => { event.currentTarget.style.display = "none"; }}
                    />
                  ) : null}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-medium text-white">{row.title}</p>
                  <p className="truncate text-xs text-stone-400">
                    {new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(row.publishedAt))}
                  </p>
                </div>
                <span className={`hidden rounded-full px-2.5 py-1 text-xs font-medium sm:inline-flex ${statusStyle(status)}`}>
                  {status === "live" ? "Live" : status === "expired" ? "Expired" : "Draft"}
                </span>
                <div className="col-span-3 flex justify-end gap-2 sm:col-span-1">
                  <Button type="button" variant="outline" size="sm" onClick={() => edit(row)}><Pencil className="size-4" /> Edit</Button>
                  <Button type="button" variant="destructiveOutline" size="sm" onClick={() => void remove(row.id)}><Trash2 className="size-4" /> Delete</Button>
                </div>
                <div className="col-start-2 text-xs text-stone-400 sm:hidden">
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-medium ${statusStyle(status)}`}>
                    {status === "live" ? "Live" : status === "expired" ? "Expired" : "Draft"}
                  </span>
                  {" · "}
                  {new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(row.publishedAt))}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="rounded-lg border border-orange-900/35 bg-black/20 p-5 text-sm text-stone-400">No notices match these filters.</p>
      )}

      <Dialog open={formOpen} onOpenChange={(open) => {
        if (open) setFormOpen(true);
        else closeForm();
      }}>
        <DialogContent className="flex max-h-[calc(100dvh-24px)] w-[calc(100vw-24px)] max-w-3xl flex-col overflow-hidden border-orange-900/50 bg-[#21110c] text-amber-50">
          <DialogHeader>
            <DialogTitle className="text-left text-xl text-white">{editing ? "Edit notice" : "Add notice"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={save} className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto py-2 pr-1">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label className="text-amber-100/90">Title</Label>
                  <Input required value={form.title} onChange={field("title")} className="border-orange-900/50 bg-stone-900/80 text-white" />
                </div>
                <div className="space-y-2">
                  <Label className="text-amber-100/90">Publish date</Label>
                  <Input required type="date" value={form.publishedAt} onChange={field("publishedAt")} className="border-orange-900/50 bg-stone-900/80 text-white" />
                </div>
                <div className="space-y-2">
                  <Label className="text-amber-100/90">Event date (optional)</Label>
                  <Input type="date" value={form.eventDate} onChange={field("eventDate")} className="border-orange-900/50 bg-stone-900/80 text-white" />
                </div>
                <div className="space-y-2">
                  <Label className="text-amber-100/90">Expiry date and time (optional)</Label>
                  <Input
                    type="datetime-local"
                    value={form.expiresAt ?? ""}
                    onChange={(event) => setForm((value) => ({ ...value, expiresAt: event.target.value || null }))}
                    className="border-orange-900/50 bg-stone-900/80 text-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-amber-100/90">Ministry tag</Label>
                  <select
                    value={form.ministrySlug}
                    onChange={(event) => setForm((value) => ({ ...value, ministrySlug: event.target.value }))}
                    className="h-10 w-full rounded-md border border-orange-900/50 bg-stone-900/80 px-3 text-white"
                  >
                    <option value="">No ministry tag</option>
                    {programmes.map((programme) => <option key={programme.updateTag} value={programme.updateTag}>{programme.title}</option>)}
                    {form.ministrySlug === "accessibility-ministries" ? <option value="accessibility-ministries">Accessibility ministries (existing tag)</option> : null}
                    {ministries.filter((ministry) => ministry.slug !== "disability-empowerment" && !programmes.some((programme) => programme.updateTag === ministry.slug)).map((ministry) => (
                      <option key={ministry.slug} value={ministry.slug}>{ministry.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label className="text-amber-100/90">Short text for the bar</Label>
                  <Textarea
                    required
                    maxLength={90}
                    value={form.shortMessage}
                    onChange={field("shortMessage")}
                    rows={2}
                    className="border-orange-900/50 bg-stone-900/80 text-white"
                  />
                  <p className="text-right text-xs text-amber-200/70">{form.shortMessage.length}/90 characters</p>
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label className="text-amber-100/90">Full message</Label>
                  <Textarea required value={form.message} onChange={field("message")} rows={5} className="border-orange-900/50 bg-stone-900/80 text-white" />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label className="text-amber-100/90">Image or flyer</Label>
                  <ImageUploadEditor
                    accept="image/*,video/*"
                    disabled={uploading}
                    ariaLabel="Upload notice image or video"
                    onFileReady={uploadFlyer}
                    className="border-orange-900/50 bg-stone-900/80 text-white file:text-amber-100"
                  />
                  {form.mediaUrl ? (
                    <div className="flex items-center justify-between gap-3 text-xs text-amber-200/70">
                      <span className="truncate">Uploaded {form.mediaType}: {form.mediaUrl}</span>
                      <Button type="button" variant="ghost" size="sm" onClick={() => setForm((value) => ({ ...value, mediaUrl: "", mediaType: "" }))}>
                        <X className="size-4" />
                      </Button>
                    </div>
                  ) : null}
                </div>
                {(["linkUrl", "linkLabel"] as const).map((key) => (
                  <div key={key} className="space-y-2">
                    <Label className="text-amber-100/90">{key === "linkUrl" ? "Link URL" : "Link label"}</Label>
                    <Input value={form[key]} onChange={field(key)} className="border-orange-900/50 bg-stone-900/80 text-white" />
                  </div>
                ))}
              </div>
              {msg ? <p className="text-sm text-red-300" role="alert">{msg}</p> : null}
            </div>
            <DialogFooter className="shrink-0 border-t border-orange-900/40 pt-4">
              <Button type="button" variant="outline" disabled={saving} onClick={closeForm}>Cancel</Button>
              <select
                aria-label="Choose whether to save as draft or publish now"
                value={form.published ? "published" : "draft"}
                disabled={saving}
                onChange={(event) => setForm((value) => ({ ...value, published: event.target.value === "published" }))}
                className="h-9 rounded-md border border-orange-900/50 bg-stone-900 px-3 text-sm text-white disabled:opacity-50"
              >
                <option value="draft">Save as draft</option>
                <option value="published">Publish now</option>
              </select>
              <Button type="submit" disabled={uploading || saving}>
                <Upload className="size-4" />{saving ? "Saving..." : form.published ? "Publish now" : "Save as draft"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
