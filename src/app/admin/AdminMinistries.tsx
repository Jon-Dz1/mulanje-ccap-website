import { useCallback, useEffect, useMemo, useState } from "react";
import { Baby, BookOpen, Globe, Hand, Handshake, Heart, Music, Pencil, Plus, Sparkles, Trash2, Upload, UserRound, Users } from "lucide-react";
import { apiUrl } from "@/lib/apiBase";
import { Button } from "../components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { getDefaultMinistryRoles, type MinistryRole } from "../data/ministryRoles";
import ImageUploadEditor from "./ImageUploadEditor";

type Ministry = { id: string; slug: string; name: string; icon: string; imageUrl: string; description: string; details: string; activities: string; teamLeadName: string; teamLeadEmail: string; teamLeadPhone: string; showJoinButton: boolean; published: boolean; sortOrder: number; rolesCustomized: boolean; roles: MinistryRole[] };
type Form = Omit<Ministry, "id" | "rolesCustomized">;
type StatusFilter = "all" | "published" | "draft";

type IconOption = { key: string; label: string; Icon: typeof Users };

const MINISTRY_ICON_CHOICES: IconOption[] = [
  { key: "Users", label: "People", Icon: Users },
  { key: "Heart", label: "Heart", Icon: Heart },
  { key: "Music", label: "Music", Icon: Music },
  { key: "BookOpen", label: "Book", Icon: BookOpen },
  { key: "Handshake", label: "Hands", Icon: Handshake },
  { key: "Globe", label: "Globe", Icon: Globe },
  { key: "Sparkles", label: "Sparkle", Icon: Sparkles },
  { key: "Baby", label: "Children", Icon: Baby },
  { key: "UserRound", label: "Person", Icon: UserRound },
  { key: "Hand", label: "Helping", Icon: Hand },
];

const empty: Form = { slug: "", name: "", icon: "Users", imageUrl: "", description: "", details: "", activities: "", teamLeadName: "", teamLeadEmail: "", teamLeadPhone: "", showJoinButton: false, published: true, sortOrder: 1, roles: [] };
const inputClass = "border-orange-900/50 bg-stone-900/80 text-white";
const pageSize = 10;

function nextSortOrder(rows: Ministry[] = []) {
  return rows.reduce((highest, row) => Math.max(highest, Number.isFinite(row.sortOrder) ? row.sortOrder : 0), 0) + 1;
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’']/g, "")
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}

function uniqueSlugFromName(name: string, rows: Ministry[], ignoreId?: string | null) {
  const baseSlug = slugify(name) || "ministry";
  const used = new Set(rows.filter((row) => row.id !== ignoreId).map((row) => row.slug));
  if (!used.has(baseSlug)) return baseSlug;
  let suffix = 2;
  let candidate = `${baseSlug}-${suffix}`;
  while (used.has(candidate)) {
    suffix += 1;
    candidate = `${baseSlug}-${suffix}`;
  }
  return candidate;
}

function shortDescriptionFromDetails(details: string) {
  return details.replace(/\r?\n+/g, " ").replace(/\s+/g, " ").trim().slice(0, 160);
}

async function responseError(response: Response, fallback: string) {
  const result = await response.json().catch(() => ({})) as { error?: string; details?: { fieldErrors?: Record<string, string[]> } };
  const fieldError = Object.values(result.details?.fieldErrors ?? {}).flat()[0];
  return fieldError ?? result.error ?? fallback;
}

export default function AdminMinistries() {
  const [rows, setRows] = useState<Ministry[]>([]);
  const [form, setForm] = useState<Form>(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [slugEditorOpen, setSlugEditorOpen] = useState(false);
  const [slugAuto, setSlugAuto] = useState(true);

  const load = useCallback(async () => {
    const response = await fetch(apiUrl("/api/admin/ministries"), { credentials: "include" });
    if (!response.ok) throw new Error(await responseError(response, "Could not load ministries."));
    setRows(((await response.json()) as { items: Ministry[] }).items);
  }, []);

  useEffect(() => { void load().catch(() => setMsg("Could not load ministries.")); }, [load]);

  function addMinistry() {
    setEditing(null);
    setSlugAuto(true);
    setSlugEditorOpen(false);
    setForm({ ...empty, sortOrder: nextSortOrder(rows), roles: [] });
    setMsg(null);
    setFormOpen(true);
  }

  function edit(row: Ministry) {
    setEditing(row.id);
    setSlugAuto(true);
    setSlugEditorOpen(false);
    setForm({
      ...row,
      roles: row.rolesCustomized ? row.roles.map((role) => ({ ...role })) : getDefaultMinistryRoles(row.slug),
    });
    setMsg(null);
    setFormOpen(true);
  }

  function closeForm(open: boolean) {
    if (!open && (saving || uploading)) return;
    setFormOpen(open);
    if (!open) {
      setEditing(null);
      setSlugAuto(true);
      setSlugEditorOpen(false);
      setForm({ ...empty, roles: [] });
      setMsg(null);
    }
  }

  const field = (key: keyof Omit<Form, "roles">) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((value) => ({ ...value, [key]: key === "sortOrder" ? Number(event.target.value) || 0 : event.target.value }));
  };

  const handleNameChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextName = event.target.value;
    setForm((value) => ({
      ...value,
      name: nextName,
      ...(slugAuto ? { slug: uniqueSlugFromName(nextName, rows, editing) || "" } : {}),
    }));
  };

  const handleSlugChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSlugAuto(false);
    setForm((value) => ({ ...value, slug: event.target.value }));
  };

  const handleDetailsChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    const nextDetails = event.target.value;
    setForm((value) => ({
      ...value,
      details: nextDetails,
      description: value.description.trim() ? value.description : shortDescriptionFromDetails(nextDetails),
    }));
  };

  const handleDescriptionChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    setForm((value) => ({ ...value, description: event.target.value }));
  };

  function updateRole(index: number, key: keyof MinistryRole, value: string | boolean) {
    setForm((current) => ({
      ...current,
      roles: current.roles.map((role, roleIndex) => roleIndex === index ? { ...role, [key]: value } : role),
    }));
  }

  function addRole() {
    setForm((current) => ({
      ...current,
      roles: [...current.roles, { key: "", name: "", title: "", position: "", bio: "", imageUrl: "", published: true, sortOrder: current.roles.length }],
    }));
  }

  function removeRole(index: number) {
    setForm((current) => ({ ...current, roles: current.roles.filter((_, roleIndex) => roleIndex !== index) }));
  }

  async function uploadRoleImage(file: File, index: number) {
    setUploading(true);
    setMsg(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch(apiUrl("/api/admin/news-media-upload"), { method: "POST", credentials: "include", body });
      const result = await response.json().catch(() => ({})) as { url?: string; mediaType?: "image" | "video"; error?: string };
      if (!response.ok || !result.url || result.mediaType !== "image") throw new Error(result.error ?? "The role image could not be uploaded.");
      updateRole(index, "imageUrl", result.url);
      setMsg("Role image uploaded. Save the ministry to keep it.");
    } catch (error) {
      setMsg(error instanceof Error ? error.message : "Could not reach the server to upload the role image.");
    } finally {
      setUploading(false);
    }
  }

  async function uploadCoverImage(file: File) {
    if (!["image/jpeg", "image/png", "image/gif", "image/webp"].includes(file.type)) {
      setMsg("Choose a JPG, PNG, GIF, or WebP cover image.");
      return;
    }
    if (file.size > 10_000_000) {
      setMsg("Cover images must be 10 MB or smaller.");
      return;
    }
    setUploading(true);
    setMsg(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch(apiUrl("/api/admin/news-media-upload"), { method: "POST", credentials: "include", body });
      const result = await response.json().catch(() => ({})) as { url?: string; mediaType?: "image" | "video"; error?: string };
      if (!response.ok || !result.url || result.mediaType !== "image") throw new Error(result.error ?? "The cover image could not be uploaded.");
      setForm((current) => ({ ...current, imageUrl: result.url! }));
      setMsg("Cover image uploaded. Save the ministry to keep it.");
    } catch (error) {
      setMsg(error instanceof Error ? error.message : "Could not reach the server to upload the cover image.");
    } finally {
      setUploading(false);
    }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setMsg(null);
    const nextDescription = form.description.trim() || shortDescriptionFromDetails(form.details);
    if (!form.name.trim()) { setMsg("Enter a ministry name."); return; }
    if (!/^[a-z0-9-]+$/.test(form.slug.trim())) { setMsg("Use lowercase letters, numbers, and hyphens for the ministry slug."); return; }
    if (rows.some((row) => row.id !== editing && row.slug === form.slug.trim())) { setMsg("This ministry link already exists. Choose a different link."); return; }
    if (!form.details.trim()) { setMsg("Enter the ministry details."); return; }
    if (form.showJoinButton && !form.teamLeadEmail.trim()) { setMsg("Enter a contact email to receive ministry applications."); return; }
    if (form.teamLeadEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.teamLeadEmail)) { setMsg("Enter a valid team email address."); return; }
    if (form.teamLeadPhone && !/^(?:09\d{8}|\+2659\d{8})$/.test(form.teamLeadPhone.replace(/[\s()-]/g, ""))) {
      setMsg("Use a Malawi number, such as 0991 234 567 or +265 991 234 567.");
      return;
    }
    const incompleteRole = form.roles.findIndex((role) => !role.title.trim());
    if (incompleteRole >= 0) { setMsg(`Enter a title for ministry role ${incompleteRole + 1}.`); return; }

    setSaving(true);
    try {
      const response = await fetch(apiUrl(editing ? `/api/admin/ministries/${editing}` : "/api/admin/ministries"), {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ...form,
          description: nextDescription,
          details: form.details.trim(),
          slug: form.slug.trim(),
          teamLeadName: form.showJoinButton ? form.teamLeadName.trim() : "",
          teamLeadEmail: form.showJoinButton ? form.teamLeadEmail.trim() : "",
          teamLeadPhone: form.showJoinButton ? form.teamLeadPhone.trim() : "",
          activities: form.activities.trim(),
          name: form.name.trim(),
        }),
      });
      if (!response.ok) throw new Error(await responseError(response, "This ministry could not be saved."));
      await load();
      setForm({ ...empty, roles: [] });
      setEditing(null);
      setSlugAuto(true);
      setSlugEditorOpen(false);
      setFormOpen(false);
      setMsg(null);
    } catch (error) {
      setMsg(error instanceof Error ? error.message : "Could not reach the server. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this ministry? This cannot be undone.")) return;
    setMsg(null);
    try {
      const response = await fetch(apiUrl(`/api/admin/ministries/${id}`), { method: "DELETE", credentials: "include" });
      if (!response.ok) throw new Error("Could not delete the ministry.");
      await load();
      setMsg("Ministry deleted.");
    } catch (error) {
      setMsg(error instanceof Error ? error.message : "Could not delete the ministry.");
    }
  }

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return rows.filter((row) => {
      const matchesQuery = !query || [row.name, row.slug, row.details, row.description].some((value) => value.toLowerCase().includes(query));
      const matchesStatus = statusFilter === "all" || (statusFilter === "published" ? row.published : !row.published);
      return matchesQuery && matchesStatus;
    });
  }, [rows, search, statusFilter]);

  const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const visibleRows = filteredRows.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    setPage((current) => Math.min(current, pageCount));
  }, [pageCount]);

  const previewDescription = form.description.trim() || shortDescriptionFromDetails(form.details) || "Ministry overview preview";
  const selectedIcon = MINISTRY_ICON_CHOICES.find((choice) => choice.key === form.icon) ?? MINISTRY_ICON_CHOICES[0];
  const IconPreview = selectedIcon.Icon;

  return (
    <div className="max-w-5xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-white">Ministries</h1>
          <p className="mt-1 text-sm text-stone-400">Manage ministry information and serving roles on the public site.</p>
        </div>
        <Button type="button" onClick={addMinistry} className="bg-orange-600 text-white hover:bg-orange-500"><Plus className="size-4" /> Add ministry</Button>
      </header>

      <div className="grid gap-3 sm:grid-cols-2">
        <Input aria-label="Search ministries" placeholder="Search ministries…" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} className={inputClass} />
        <select aria-label="Filter by publication status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value as StatusFilter); setPage(1); }} className="h-10 rounded-md border border-orange-900/50 bg-stone-900/80 px-3 text-white">
          <option value="all">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </select>
      </div>

      {msg ? <p role="status" className="text-sm text-amber-200/90">{msg}</p> : null}

      {visibleRows.length ? (
        <ul className="divide-y divide-orange-900/40 overflow-hidden rounded-xl border border-orange-900/40 bg-black/20">
          {visibleRows.map((row) => (
            <li key={row.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-white">{row.name}</p>
                {row.teamLeadName ? <p className="truncate text-sm text-stone-400">{row.teamLeadName}</p> : null}
                <p className="mt-1 line-clamp-1 text-xs text-stone-400">{row.description.split(/\r?\n/)[0]}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${row.published ? "bg-green-950/70 text-green-300" : "bg-stone-800 text-stone-300"}`}>{row.published ? "Published" : "Draft"}</span>
                <Button type="button" variant="outline" size="sm" onClick={() => edit(row)}><Pencil className="size-4" /><span className="hidden sm:inline">Edit</span></Button>
                <Button type="button" variant="destructiveOutline" size="sm" onClick={() => void remove(row.id)} aria-label={`Delete ${row.name}`}><Trash2 className="size-4" /><span className="hidden sm:inline">Delete</span></Button>
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="rounded-lg border border-orange-900/35 bg-black/20 p-5 text-sm text-stone-400">No ministries match these filters.</p>}

      {filteredRows.length > 0 ? (
        <nav className="flex items-center justify-between gap-4 text-sm text-stone-400" aria-label="Ministry pages">
          <span>Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filteredRows.length)} of {filteredRows.length}</span>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
            <span className="px-2 text-stone-300">Page {page} of {pageCount}</span>
            <Button type="button" variant="outline" size="sm" disabled={page >= pageCount} onClick={() => setPage((value) => value + 1)}>Next</Button>
          </div>
        </nav>
      ) : null}

      <Dialog open={formOpen} onOpenChange={closeForm}>
        <DialogContent className="admin-modal h-[calc(100dvh-48px)] max-h-[calc(100dvh-48px)] w-[calc(100vw-24px)] overflow-hidden border-orange-900/50 bg-[#21110c] p-4 text-amber-50 sm:max-w-3xl sm:p-6">
          <DialogHeader><DialogTitle className="text-left text-xl text-white">{editing ? "Edit ministry" : "Add ministry"}</DialogTitle></DialogHeader>
          <form noValidate onSubmit={save} className="admin-modal-form">
            <div className="admin-modal-body space-y-5 overscroll-contain pr-2">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="ministry-name" className="text-amber-100/90">Name<span className="ml-1 text-red-400" aria-hidden="true">*</span></Label>
                  <Input id="ministry-name" required value={form.name} onChange={handleNameChange} className={inputClass} />
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-400">
                    <span>Link: /ministries/{form.slug || "your-slug"}</span>
                    <button type="button" className="text-amber-200 underline underline-offset-2 hover:text-white" aria-expanded={slugEditorOpen} onClick={() => setSlugEditorOpen((open) => !open)}>
                      {slugEditorOpen ? "Hide link" : "Edit link"}
                    </button>
                  </div>
                  {slugEditorOpen ? (
                    <div className="space-y-2">
                      <Label htmlFor="ministry-slug" className="text-amber-100/90">URL slug<span className="ml-1 text-red-400" aria-hidden="true">*</span></Label>
                      <Input id="ministry-slug" required pattern="[a-z0-9-]+" value={form.slug} onChange={handleSlugChange} className={inputClass} />
                    </div>
                  ) : null}
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <Label className="text-amber-100/90">Icon</Label>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {MINISTRY_ICON_CHOICES.map(({ key, label, Icon }) => {
                      const selected = form.icon === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setForm((current) => ({ ...current, icon: key }))}
                          className={`flex items-center justify-center gap-2 rounded-md border px-2 py-2 text-xs font-medium transition ${selected ? "border-orange-400 bg-orange-500/10 text-orange-100" : "border-orange-900/50 bg-stone-900/80 text-stone-300 hover:border-orange-400/80 hover:text-white"}`}
                          aria-pressed={selected}
                        >
                          <Icon className="size-4" />
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="ministry-order" className="text-amber-100/90">Display order</Label>
                    <span className="text-[11px] text-stone-400">1 = first</span>
                  </div>
                  <Input id="ministry-order" type="number" step="1" value={form.sortOrder} onChange={field("sortOrder")} className={inputClass} />
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <Label className="text-amber-100/90">Cover image</Label>
                  <ImageUploadEditor
                    accept="image/jpeg,image/png,image/gif,image/webp"
                    disabled={uploading || saving}
                    ariaLabel="Upload ministry cover image"
                    onFileReady={uploadCoverImage}
                    className="border-orange-900/50 bg-stone-900/80 text-white file:mr-3 file:rounded-md file:border-0 file:bg-orange-600 file:px-3 file:py-2 file:text-sm file:font-medium file:text-white file:hover:bg-orange-500"
                  />
                  {form.imageUrl ? (
                    <div className="space-y-2">
                      <img src={form.imageUrl} alt="Ministry cover preview" className="h-36 w-full max-w-sm rounded-lg object-cover" />
                      <Button type="button" variant="destructiveOutline" size="sm" onClick={() => setForm((current) => ({ ...current, imageUrl: "" }))}>Remove cover image</Button>
                    </div>
                  ) : null}
                  <p className="text-xs text-stone-400">JPG, PNG, GIF, or WebP · up to 10 MB.</p>
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <div className="flex items-center justify-between gap-3">
                    <Label htmlFor="ministry-description" className="text-amber-100/90">Card description</Label>
                    <span className="text-xs text-stone-400">{Math.min(form.description.length, 160)} / 160</span>
                  </div>
                  <Textarea id="ministry-description" maxLength={160} value={form.description} onChange={handleDescriptionChange} rows={3} className={inputClass} placeholder="Short description for the ministry card" />
                  <p className="text-xs text-stone-400">Optional. If blank, it will use the first 160 characters of the ministry overview.</p>
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="ministry-details" className="text-amber-100/90">About this ministry<span className="ml-1 text-red-400" aria-hidden="true">*</span></Label>
                  <Textarea id="ministry-details" required value={form.details} onChange={handleDetailsChange} rows={5} className={inputClass} />
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="ministry-activities" className="text-amber-100/90">Activities</Label>
                  <Textarea id="ministry-activities" value={form.activities} onChange={field("activities")} rows={4} placeholder={"Sunday choir practice\nMonthly visits to the hospital"} className={inputClass} />
                  <p className="text-xs text-stone-400">Enter one activity on each line.</p>
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <Label className="text-amber-100/90">Public card preview</Label>
                  <div className="rounded-xl border border-orange-900/40 bg-black/20 p-3">
                    <div className="overflow-hidden rounded-lg bg-white shadow-sm">
                      {form.imageUrl ? <img src={form.imageUrl} alt="Ministry preview" className="aspect-[16/9] w-full object-cover" /> : (
                        <div className="flex aspect-[16/9] items-center justify-center bg-orange-50"><IconPreview className="size-12 text-orange-700" aria-hidden /></div>
                      )}
                      <div className="p-4">
                        <h3 className="mb-2 text-xl font-semibold text-slate-900">{form.name || "Ministry name"}</h3>
                        <p className="text-sm text-slate-700">{previewDescription}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <section className="space-y-4 border-t border-orange-900/40 pt-5">
                <div>
                  <h3 className="text-lg font-medium text-white">Who receives applications to join</h3>
                  <p className="mt-1 text-xs text-stone-400">Used to route ministry applications; these contact details are not shown publicly.</p>
                </div>
                <label className="flex items-start gap-2 text-sm text-amber-100/90">
                  <input type="checkbox" checked={form.showJoinButton} onChange={(event) => setForm((current) => ({ ...current, showJoinButton: event.target.checked }))} className="mt-1 accent-orange-500" />
                  <span>Show a “Join this ministry” button on the public page</span>
                </label>
                {form.showJoinButton ? <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2"><Label htmlFor="ministry-lead-name" className="text-amber-100/90">Contact person</Label><Input id="ministry-lead-name" value={form.teamLeadName} onChange={field("teamLeadName")} className={inputClass} placeholder="Name to be confirmed" /></div>
                  <div className="space-y-2"><Label htmlFor="ministry-lead-email" className="text-amber-100/90">Email for applications<span className="ml-1 text-red-400" aria-hidden="true">*</span></Label><Input id="ministry-lead-email" type="email" required value={form.teamLeadEmail} onChange={field("teamLeadEmail")} className={inputClass} placeholder="team.leader@example.org" /></div>
                  <div className="space-y-2"><Label htmlFor="ministry-lead-phone" className="text-amber-100/90">WhatsApp / phone</Label><Input id="ministry-lead-phone" type="tel" value={form.teamLeadPhone} onChange={field("teamLeadPhone")} className={inputClass} placeholder="0991 234 567 or +265 991 234 567" /><p className="text-xs text-stone-400">Use a Malawi number.</p></div>
                </div> : null}
              </section>

              <section className="space-y-4 border-t border-orange-900/40 pt-5">
                <div className="flex items-center justify-between gap-4">
                  <div><h3 className="text-lg font-medium text-white">Ministry roles</h3><p className="mt-1 text-xs text-stone-400">Edit the serving roles and responsibilities shown on the ministry page.</p></div>
                  <Button type="button" variant="outline" onClick={addRole} disabled={uploading}><Plus className="size-4" /> Add role</Button>
                </div>
                <div className="space-y-4">
                  {form.roles.map((role, index) => (
                    <div key={role.id ?? `${role.key}-${index}`} className="space-y-4 rounded-lg border border-orange-900/40 bg-stone-900/50 p-4">
                      <div className="flex items-center justify-between"><h4 className="font-medium text-white">Role {index + 1}</h4><Button type="button" variant="ghost" size="icon" onClick={() => removeRole(index)} aria-label={`Remove role ${index + 1}`}><Trash2 className="size-4" /></Button></div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2"><Label className="text-amber-100/90">Role title<span className="ml-1 text-red-400" aria-hidden="true">*</span></Label><Input required value={role.title} onChange={(event) => updateRole(index, "title", event.target.value)} className={inputClass} /></div>
                        <div className="space-y-2"><Label className="text-amber-100/90">Person name</Label><Input value={role.name} onChange={(event) => updateRole(index, "name", event.target.value)} className={inputClass} placeholder="Name to be confirmed" /></div>
                        <div className="space-y-2"><Label className="text-amber-100/90">Position / responsibility</Label><Input value={role.position} onChange={(event) => updateRole(index, "position", event.target.value)} className={inputClass} /></div>
                        <div className="space-y-2"><Label className="text-amber-100/90">Image URL or upload</Label><Input value={role.imageUrl} onChange={(event) => updateRole(index, "imageUrl", event.target.value)} className={inputClass} /><ImageUploadEditor accept="image/*" disabled={uploading || saving} ariaLabel={`Upload ministry role ${index + 1} image`} onFileReady={(file) => uploadRoleImage(file, index)} className="border-orange-900/50 bg-stone-900/80 text-white file:mr-3 file:rounded-md file:border-0 file:bg-orange-600 file:px-3 file:py-2 file:text-sm file:font-medium file:text-white file:hover:bg-orange-500" /></div>
                        <div className="space-y-2 sm:col-span-2"><Label className="text-amber-100/90">Responsibilities</Label><Textarea value={role.bio} onChange={(event) => updateRole(index, "bio", event.target.value)} rows={3} className={inputClass} /></div>
                      </div>
                      <label className="flex items-center gap-2 text-sm text-amber-100/90"><input type="checkbox" checked={role.published} onChange={(event) => updateRole(index, "published", event.target.checked)} /> Published</label>
                    </div>
                  ))}
                  {form.roles.length === 0 ? <p className="rounded-lg border border-dashed border-orange-900/50 p-6 text-sm text-amber-200/70">No ministry roles yet.</p> : null}
                </div>
              </section>

              {msg ? <p role="alert" className="text-sm text-red-300">{msg}</p> : null}
            </div>

            <DialogFooter className="admin-modal-footer shrink-0 border-t border-orange-900/40 bg-[#21110c] pt-4">
              <Button type="button" variant="outline" onClick={() => closeForm(false)} disabled={saving || uploading}>Cancel</Button>
              <select aria-label="Ministry status" value={form.published ? "published" : "draft"} disabled={saving} onChange={(event) => setForm((value) => ({ ...value, published: event.target.value === "published" }))} className="h-9 rounded-md border border-orange-900/50 bg-stone-900 px-3 text-sm text-white disabled:opacity-50">
                <option value="draft">Save as draft</option>
                <option value="published">Publish now</option>
              </select>
              <Button type="submit" disabled={saving || uploading}><Upload className="size-4" />{saving ? "Saving…" : editing ? "Update ministry" : form.published ? "Publish ministry" : "Save as draft"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
