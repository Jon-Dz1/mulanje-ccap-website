import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Link } from "react-router";
import { apiUrl } from "@/lib/apiBase";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { eventDateInputValue, eventDateKey, formatEventDate, parseEventDate } from "../lib/eventDates";
import ImageUploadEditor from "./ImageUploadEditor";

type EventRow = { id: string; title: string; date: string; time: string; location: string; description: string; category: string; imageUrl: string; published: boolean; sortOrder: number };
type EventForm = Omit<EventRow, "id" | "time"> & { startTime: string; endTime: string; timeToBeConfirmed: boolean; allDay: boolean; repeat: "none" | "weekly" | "monthly"; repeatUntil: string };
type DateFilter = "all" | "upcoming" | "past";
type StatusFilter = "all" | "published" | "draft";
const categories = ["Worship", "Prayer", "Youth", "Women", "Outreach", "Special event"] as const;
const emptyForm: EventForm = { title: "", date: "", startTime: "", endTime: "", timeToBeConfirmed: false, allDay: false, location: "", description: "", category: "Worship", imageUrl: "", published: true, sortOrder: 0, repeat: "none", repeatUntil: "" };
const inputClass = "border-orange-900/50 bg-stone-900/80 text-white";

function formatTime(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(new Date(2000, 0, 1, hours, minutes));
}

function timeInputValue(value: string) {
  const match = value.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return "";
  let hours = Number(match[1]) % 12;
  if (match[3].toLocaleUpperCase() === "PM") hours += 12;
  return `${String(hours).padStart(2, "0")}:${match[2]}`;
}

function eventTimeFields(value: string) {
  if (value.trim().toLocaleLowerCase() === "to be confirmed") {
    return { startTime: "", endTime: "", timeToBeConfirmed: true, allDay: false };
  }
  if (value.trim().toLocaleLowerCase() === "all day") {
    return { startTime: "", endTime: "", timeToBeConfirmed: false, allDay: true };
  }
  const [start = "", end = ""] = value.split(/\s+-\s+/, 2);
  return { startTime: timeInputValue(start), endTime: timeInputValue(end), timeToBeConfirmed: false, allDay: false };
}

export default function AdminEvents() {
  const [rows, setRows] = useState<EventRow[]>([]);
  const [form, setForm] = useState<EventForm>(emptyForm);
  const [editing, setEditing] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<"title" | "date" | "time" | "repeatUntil", string>>>({});
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    const response = await fetch(apiUrl("/api/admin/events"), { credentials: "include" });
    if (!response.ok) throw new Error("Could not load events.");
    setRows(((await response.json()) as { items: EventRow[] }).items);
  }, []);
  useEffect(() => { void load().catch(() => setMsg("Could not load events.")); }, [load]);

  function addEvent() {
    setEditing(null);
    setForm(emptyForm);
    setFieldErrors({});
    setMsg(null);
    setFormOpen(true);
  }
  function edit(row: EventRow) {
    setEditing(row.id);
    setForm({ ...row, ...eventTimeFields(row.time), date: eventDateInputValue(row.date), imageUrl: row.imageUrl ?? "", repeat: "none", repeatUntil: "" });
    setFieldErrors({});
    setMsg(null);
    setFormOpen(true);
  }
  function closeForm(open: boolean) {
    if (!open && saving) return;
    setFormOpen(open);
    if (!open) {
      setEditing(null);
      setForm(emptyForm);
      setMsg(null);
    }
  }
  async function save(event: React.FormEvent) {
    event.preventDefault();
    setMsg(null);
    const errors: typeof fieldErrors = {};
    if (!form.title.trim()) errors.title = "Enter an event title.";
    if (!form.date) errors.date = "Choose an event date.";
    if (!form.timeToBeConfirmed && !form.allDay && (!form.startTime || !form.endTime)) errors.time = "Choose both start and end times, mark the event as all day, or mark the time to be confirmed.";
    if (!form.timeToBeConfirmed && !form.allDay && form.startTime && form.endTime && form.endTime <= form.startTime) errors.time = "End time must be after start time.";
    if (!editing && form.repeat !== "none" && !form.repeatUntil) errors.repeatUntil = "Choose when the repeated events should end.";
    if (!editing && form.repeat !== "none" && form.date && form.repeatUntil && form.repeatUntil < form.date) errors.repeatUntil = "Repeat until must be on or after the event date.";
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;
    setSaving(true);
    try {
      const { startTime, endTime, timeToBeConfirmed, allDay, repeat, repeatUntil, ...eventForm } = form;
      const payload = {
        ...eventForm,
        title: form.title.trim(),
        location: form.location.trim(),
        time: allDay ? "All day" : timeToBeConfirmed ? "To be confirmed" : `${formatTime(startTime)} - ${formatTime(endTime)}`,
        ...(editing ? {} : { repeat, ...(repeat === "none" ? {} : { repeatUntil }) }),
      };
      const response = await fetch(apiUrl(editing ? `/api/admin/events/${editing}` : "/api/admin/events"), {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({})) as { error?: string; details?: { fieldErrors?: Record<string, string[]> } };
        setMsg(result.details?.fieldErrors?.repeatUntil?.[0] ?? result.details?.fieldErrors?.date?.[0] ?? result.error ?? "Save failed.");
        return;
      }
      setFormOpen(false);
      setEditing(null);
      setForm(emptyForm);
      setFieldErrors({});
      await load();
      setMsg(!editing && form.repeat !== "none" ? "Repeating events saved." : "Event saved.");
    } catch {
      setMsg("Could not reach the server. Please try again.");
    } finally {
      setSaving(false);
    }
  }
  async function remove(id: string) {
    if (!confirm("Delete this event? This cannot be undone.")) return;
    setMsg(null);
    try {
      const response = await fetch(apiUrl(`/api/admin/events/${id}`), { method: "DELETE", credentials: "include" });
      if (!response.ok) {
        setMsg(((await response.json().catch(() => ({}))) as { error?: string }).error ?? "Delete failed.");
        return;
      }
      await load();
      setMsg("Event deleted.");
    } catch {
      setMsg("Could not reach the server. Please try again.");
    }
  }
  const field = (key: keyof EventForm) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const value = event.target.type === "checkbox" && event.target instanceof HTMLInputElement
      ? event.target.checked
      : event.target.value;
    setForm((current) => ({ ...current, [key]: value }));
    if (key === "title" || key === "date" || key === "repeatUntil") {
      setFieldErrors((current) => ({ ...current, [key]: undefined }));
    }
  };
  function changeTime(key: "startTime" | "endTime", value: string) {
    const next = { ...form, [key]: value };
    setForm(next);
    setFieldErrors((current) => ({
      ...current,
      time: next.startTime && next.endTime && next.endTime <= next.startTime
        ? "End time must be after start time."
        : undefined,
    }));
  }

  async function uploadCover(file: File) {
    if (file.type !== "image/jpeg" && file.type !== "image/png") throw new Error("Choose a JPG or PNG image.");
    if (file.size > 10 * 1024 * 1024) throw new Error("Cover images must be 10 MB or smaller.");
    setUploading(true);
    setMsg(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch(apiUrl("/api/admin/news-media-upload"), { method: "POST", credentials: "include", body });
      const result = await response.json().catch(() => ({})) as { url?: string; mediaType?: string; error?: string };
      if (!response.ok || !result.url || result.mediaType !== "image") throw new Error(result.error ?? "Image upload failed.");
      const imageUrl = result.url;
      setForm((current) => ({ ...current, imageUrl }));
      setMsg("Cover image uploaded. Save the event to keep it.");
    } finally {
      setUploading(false);
    }
  }

  const query = search.trim().toLocaleLowerCase();
  const today = eventDateKey(new Date());
  const filteredRows = rows.filter((row) => {
    const matchesSearch = !query || [row.title, row.location, row.category, row.description, row.date, row.time]
      .some((value) => value.toLocaleLowerCase().includes(query));
    const date = parseEventDate(row.date);
    const matchesDate = dateFilter === "all" || (dateFilter === "upcoming"
      ? Boolean(date && eventDateKey(date) >= today)
      : Boolean(date && eventDateKey(date) < today));
    const matchesStatus = statusFilter === "all" || row.published === (statusFilter === "published");
    return matchesSearch && matchesDate && matchesStatus;
  });
  const pageSize = 10;
  const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const visibleRows = filteredRows.slice((page - 1) * pageSize, page * pageSize);
  const formDate = parseEventDate(form.date);
  const readableFormDate = formDate
    ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(formDate)
    : "";
  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  return <div className="max-w-5xl space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-3xl font-semibold text-white">Events</h1>
        <p className="mt-2 text-xs text-amber-200/60">{rows.filter((row) => row.published).length} published · {rows.filter((row) => !row.published).length} drafts</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={addEvent}><Plus className="size-4" aria-hidden /> Add event</Button>
        <Button asChild type="button" variant="outline"><Link to="/events">View public calendar</Link></Button>
      </div>
    </header>
    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(11rem,0.55fr)_minmax(10rem,0.45fr)]">
      <Input aria-label="Search events" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search events…" className={inputClass} />
      <select aria-label="Filter by event date" value={dateFilter} onChange={(event) => { setDateFilter(event.target.value as DateFilter); setPage(1); }} className="h-10 w-full rounded-md border border-orange-900/50 bg-stone-900/80 px-3 text-white">
        <option value="upcoming">Upcoming</option>
        <option value="past">Past</option>
        <option value="all">All</option>
      </select>
      <select aria-label="Filter by publication status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value as StatusFilter); setPage(1); }} className="h-10 w-full rounded-md border border-orange-900/50 bg-stone-900/80 px-3 text-white">
        <option value="all">All statuses</option>
        <option value="published">Published</option>
        <option value="draft">Draft</option>
      </select>
    </div>
    {msg ? <p className="text-sm text-amber-200/90" role="status">{msg}</p> : null}
    {visibleRows.length ? (
      <ul className="divide-y divide-orange-900/40 overflow-hidden rounded-xl border border-orange-900/40 bg-black/20">
        {visibleRows.map((row) => {
          const eventDate = parseEventDate(row.date);
          const isPast = Boolean(eventDate && eventDateKey(eventDate) < today);
          return (
          <li key={row.id} className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-white">{row.title}</p>
              <p className="truncate text-xs text-stone-400">
                {row.time.trim().toLocaleLowerCase() === "to be confirmed" ? "Time to be confirmed" : row.time}
                {row.location && !(row.time.trim().toLocaleLowerCase() === "to be confirmed" && row.location.trim().toLocaleLowerCase() === "to be confirmed") ? `${row.time ? " · " : ""}${row.location}` : ""}
                {row.category ? ` · ${row.category}` : ""}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${row.published ? "bg-green-950/70 text-green-300" : "bg-stone-800 text-stone-300"}`}>
                  {row.published ? "Published" : "Draft"}
                </span>
                {isPast ? (
                  <span className="rounded-full bg-stone-800 px-2.5 py-1 text-xs font-medium text-stone-300">Past</span>
                ) : null}
                <time className="whitespace-nowrap text-sm text-stone-300" dateTime={eventDateInputValue(row.date) || undefined}>
                  {formatEventDate(row.date)}
                </time>
              </div>
            </div>
            <div className="flex shrink-0 justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => edit(row)}><Pencil className="size-4" /> Edit</Button>
              <Button type="button" variant="destructiveOutline" size="sm" onClick={() => void remove(row.id)}><Trash2 className="size-4" /> Delete</Button>
            </div>
          </li>
          );
        })}
      </ul>
    ) : <p className="rounded-lg border border-orange-900/35 bg-black/20 p-5 text-sm text-stone-400">No events match these filters.</p>}
    {filteredRows.length > 0 ? (
      <nav className="flex items-center justify-between gap-4 text-sm text-stone-400" aria-label="Event pages">
        <span>Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filteredRows.length)} of {filteredRows.length}</span>
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" className="border-orange-800 bg-transparent text-amber-100 hover:bg-white/10 hover:text-white disabled:opacity-40 disabled:text-stone-500" disabled={page === 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
          <span className="flex items-center px-2 text-stone-300">Page {page} of {pageCount}</span>
          <Button type="button" variant="outline" size="sm" className="border-orange-800 bg-transparent text-amber-100 hover:bg-white/10 hover:text-white disabled:opacity-40 disabled:text-stone-500" disabled={page >= pageCount} onClick={() => setPage((value) => value + 1)}>Next</Button>
        </div>
      </nav>
    ) : null}
    <Dialog open={formOpen} onOpenChange={closeForm}>
      <DialogContent className="admin-modal h-[calc(100dvh-48px)] max-h-[calc(100dvh-48px)] w-[calc(100vw-24px)] overflow-hidden border-orange-900/50 bg-[#21110c] p-4 text-amber-50 sm:max-w-2xl sm:p-6">
        <DialogHeader>
          <DialogTitle className="text-left text-xl text-white">{editing ? "Edit event" : "Add event"}</DialogTitle>
        </DialogHeader>
        <form noValidate onSubmit={save} className="admin-modal-form">
          <div className="admin-modal-body space-y-4 overscroll-contain pr-2">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="event-title" className="text-amber-100/90">Title<span className="ml-1 text-red-400" aria-hidden="true">*</span></Label>
              <Input id="event-title" required aria-invalid={Boolean(fieldErrors.title)} value={form.title} onChange={field("title")} className={inputClass} />
              {fieldErrors.title ? <p className="text-sm text-red-400" role="alert">{fieldErrors.title}</p> : null}
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="event-date" className="text-amber-100/90">Event date<span className="ml-1 text-red-400" aria-hidden="true">*</span></Label>
                {readableFormDate ? <span className="text-xs text-stone-300">{readableFormDate}</span> : null}
              </div>
              <Input id="event-date" required aria-invalid={Boolean(fieldErrors.date)} type="date" value={form.date} onChange={field("date")} className={inputClass} />
              {fieldErrors.date ? <p className="text-sm text-red-400" role="alert">{fieldErrors.date}</p> : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="event-category" className="text-amber-100/90">Category</Label>
              <select id="event-category" value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))} className="h-10 w-full rounded-md border border-orange-900/50 bg-stone-900/80 px-3 text-white">
                {!categories.includes(form.category as typeof categories[number]) ? <option value={form.category}>{form.category} (existing)</option> : null}
                {categories.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="event-location" className="text-amber-100/90">Location (optional)</Label>
              <Input id="event-location" value={form.location} onChange={field("location")} className={inputClass} />
            </div>
            <div className="space-y-3 sm:col-span-2">
              <Label className="text-amber-100/90">Event time</Label>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2"><Label htmlFor="event-start-time" className="text-amber-100/90">Start</Label><Input id="event-start-time" type="time" disabled={form.timeToBeConfirmed || form.allDay} value={form.startTime} onChange={(event) => changeTime("startTime", event.target.value)} className={inputClass} /></div>
                <div className="space-y-2"><Label htmlFor="event-end-time" className="text-amber-100/90">End</Label><Input id="event-end-time" type="time" disabled={form.timeToBeConfirmed || form.allDay} value={form.endTime} onChange={(event) => changeTime("endTime", event.target.value)} className={inputClass} /></div>
              </div>
              <label className="flex items-center gap-2 text-sm text-amber-100/90">
                <input type="checkbox" checked={form.allDay} onChange={(event) => { setForm((current) => ({ ...current, allDay: event.target.checked, timeToBeConfirmed: false, startTime: "", endTime: "" })); setFieldErrors((current) => ({ ...current, time: undefined })); }} />
                All day
              </label>
              <label className="flex items-center gap-2 text-sm text-amber-100/90">
                <input type="checkbox" checked={form.timeToBeConfirmed} onChange={(event) => { setForm((current) => ({ ...current, timeToBeConfirmed: event.target.checked, allDay: false })); setFieldErrors((current) => ({ ...current, time: undefined })); }} />
                Time to be confirmed
              </label>
              {fieldErrors.time ? <p className="text-sm text-red-400" role="alert">{fieldErrors.time}</p> : null}
            </div>
            {!editing ? (
              <div className="space-y-3 sm:col-span-2">
                <div className="space-y-2">
                  <Label htmlFor="event-repeat" className="text-amber-100/90">Repeat</Label>
                  <select id="event-repeat" value={form.repeat} onChange={(event) => setForm((current) => ({ ...current, repeat: event.target.value as EventForm["repeat"], repeatUntil: "" }))} className="h-10 w-full rounded-md border border-orange-900/50 bg-stone-900/80 px-3 text-white">
                    <option value="none">Does not repeat</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>
                {form.repeat !== "none" ? (
                  <div className="space-y-2">
                    <Label htmlFor="event-repeat-until" className="text-amber-100/90">Repeat until<span className="ml-1 text-red-400" aria-hidden="true">*</span></Label>
                    <Input id="event-repeat-until" required type="date" min={form.date} aria-invalid={Boolean(fieldErrors.repeatUntil)} value={form.repeatUntil} onChange={field("repeatUntil")} className={inputClass} />
                    {fieldErrors.repeatUntil ? <p className="text-sm text-red-400" role="alert">{fieldErrors.repeatUntil}</p> : <p className="text-xs text-stone-400">Each occurrence is saved separately. Monthly events are skipped in months without this day.</p>}
                  </div>
                ) : null}
              </div>
            ) : null}
            <div className="space-y-2 sm:col-span-2">
              <Label className="text-amber-100/90">Cover image (optional)</Label>
              <ImageUploadEditor accept="image/jpeg,image/png" disabled={uploading || saving} ariaLabel="Upload event cover image" onFileReady={uploadCover} className={`${inputClass} file:mr-3 file:rounded-md file:border-0 file:bg-orange-600 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-white hover:file:bg-orange-500`} />
              <p className="text-xs text-stone-400">JPG or PNG, max 10 MB (optimized automatically)</p>
              {form.imageUrl ? (
                <div className="space-y-2">
                  <img src={form.imageUrl} alt="Event cover preview" className="max-h-48 w-full rounded-md border border-orange-900/40 object-cover" />
                  <Button type="button" variant="destructiveOutline" size="sm" onClick={() => setForm((current) => ({ ...current, imageUrl: "" }))}>Remove cover image</Button>
                </div>
              ) : null}
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="event-description" className="text-amber-100/90">Description</Label>
              <Textarea id="event-description" maxLength={8000} value={form.description} onChange={field("description")} rows={4} className={inputClass} />
            </div>
          </div>
          {msg ? <p className="text-sm text-red-300" role="alert">{msg}</p> : null}
          </div>
          <DialogFooter className="admin-modal-footer shrink-0 border-t border-orange-900/40 bg-[#21110c] pt-4">
            <Button type="button" variant="outline" onClick={() => closeForm(false)} disabled={saving}>Cancel</Button>
            <select aria-label="Event status" value={form.published ? "published" : "draft"} disabled={saving} onChange={(event) => setForm((current) => ({ ...current, published: event.target.value === "published" }))} className="h-9 rounded-md border border-orange-900/50 bg-stone-900 px-3 text-sm text-white disabled:opacity-50">
              <option value="draft">Save as draft</option>
              <option value="published">Publish now</option>
            </select>
            <Button type="submit" disabled={saving || uploading}>{saving ? "Saving…" : form.published ? editing ? "Update event" : "Publish event" : "Save draft"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  </div>;
}
