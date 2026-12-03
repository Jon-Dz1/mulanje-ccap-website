import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GripVertical, Pencil, Plus, Trash2, Upload, UserRound } from "lucide-react";
import { apiUrl } from "@/lib/apiBase";
import { Button } from "../components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import ImageUploadEditor from "./ImageUploadEditor";
import { formatLeaderName, getLeadershipDisplayTitle } from "../data/leadership";

type Person = { id: string; name: string; title: string; position: string; category: string; imageUrl: string; contactEmail: string; contactPhone: string; showContactDetails: boolean; published: boolean; sortOrder: number };
type PersonForm = Omit<Person, "id" | "position">;
type StatusFilter = "all" | "published" | "draft";
const emptyForm: PersonForm = { name: "", title: "", category: "Spiritual & Governing Leadership", imageUrl: "", contactEmail: "", contactPhone: "", showContactDetails: false, published: true, sortOrder: 0 };
const inputClass = "border-orange-900/50 bg-stone-900/80 text-white";
const pageSize = 20;
const maxImageBytes = 10_000_000;
const addGroupOption = "__add_new_group__";

function isManagedLeadershipImage(value: string) {
  try {
    const filename = new URL(value, window.location.origin).pathname.split("/").pop() ?? "";
    return /^leadership-\d+-[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.webp$/i.test(filename);
  } catch {
    return false;
  }
}

async function responseError(response: Response, fallback: string) {
  const result = await response.json().catch(() => ({})) as { error?: string };
  return result.error ?? fallback;
}

export default function AdminLeadership() {
  const [rows, setRows] = useState<Person[]>([]);
  const [form, setForm] = useState<PersonForm>(emptyForm);
  const [editing, setEditing] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [newCategory, setNewCategory] = useState("");
  const [addingCategory, setAddingCategory] = useState(false);
  const [page, setPage] = useState(1);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const pendingUploadsRef = useRef(new Set<string>());
  const titleInputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const response = await fetch(apiUrl("/api/admin/leadership"), { credentials: "include" });
    if (!response.ok) throw new Error(await responseError(response, "Could not load leadership."));
    setRows(((await response.json()) as { items: Person[] }).items);
  }, []);
  useEffect(() => { void load().catch(() => setMsg("Could not load leadership.")); }, [load]);

  async function cleanupUploads(urls = [...pendingUploadsRef.current]) {
    const managedUrls = [...new Set(urls.filter(isManagedLeadershipImage))];
    if (!managedUrls.length) return true;
    try {
      const response = await fetch(apiUrl("/api/admin/leadership/uploads"), {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ urls: managedUrls }),
      });
      if (!response.ok) {
        setMsg(await responseError(response, "Could not remove unused leadership images."));
        return false;
      }
      managedUrls.forEach((url) => pendingUploadsRef.current.delete(url));
      return true;
    } catch {
      setMsg("Could not reach the server to remove unused leadership images.");
      return false;
    }
  }

  function addPerson() {
    setEditing(null);
    setForm({
      ...emptyForm,
      sortOrder: rows.reduce((highest, row) => Math.max(highest, row.sortOrder), 0) + 1,
    });
    setMsg(null);
    setUploadProgress(0);
    setNewCategory("");
    setAddingCategory(false);
    setFormOpen(true);
  }
  function edit(row: Person) {
    setEditing(row.id);
    setForm({
      name: row.name,
      title: row.title,
      category: row.category,
      imageUrl: row.imageUrl,
      contactEmail: row.contactEmail,
      contactPhone: row.contactPhone,
      showContactDetails: row.showContactDetails,
      published: row.published,
      sortOrder: row.sortOrder,
    });
    setMsg(null);
    setUploadProgress(0);
    setNewCategory("");
    setAddingCategory(false);
    setFormOpen(true);
  }
  function closeForm(open: boolean) {
    if (!open && (saving || uploading)) return;
    setFormOpen(open);
    if (!open) {
      setEditing(null);
      setForm({ ...emptyForm });
      setMsg(null);
      setUploadProgress(0);
      void cleanupUploads();
    }
  }

  useEffect(() => {
    if (!formOpen || !editing) return;
    const frame = requestAnimationFrame(() => {
      const input = titleInputRef.current;
      if (!input) return;
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    });
    return () => cancelAnimationFrame(frame);
  }, [editing, formOpen]);

  async function uploadImage(file: File) {
    const allowed = new Set(["image/jpeg", "image/png", "image/gif", "image/webp"]);
    if (!allowed.has(file.type)) {
      setMsg("Choose a JPG, PNG, GIF, or WebP image.");
      return;
    }
    if (file.size > maxImageBytes) {
      setMsg("Leadership images must be 10 MB or smaller.");
      return;
    }
    setUploading(true);
    setUploadProgress(0);
    setMsg(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const result = await new Promise<{ url: string }>((resolve, reject) => {
        const request = new XMLHttpRequest();
        request.open("POST", apiUrl("/api/admin/leadership-image-upload"));
        request.withCredentials = true;
        request.upload.onprogress = (event) => {
          if (event.lengthComputable) setUploadProgress(Math.round((event.loaded / event.total) * 100));
        };
        request.onerror = () => reject(new Error("Could not reach the server to upload the image."));
        request.onload = () => {
          let response: { url?: string; error?: string } = {};
          try { response = JSON.parse(request.responseText) as typeof response; } catch { /* Response may be empty. */ }
          if (request.status < 200 || request.status >= 300 || !response.url) {
            reject(new Error(response.error ?? "Image upload failed."));
            return;
          }
          resolve({ url: response.url });
        };
        request.send(body);
      });
      pendingUploadsRef.current.add(result.url);
      setForm((value) => ({ ...value, imageUrl: result.url }));
      setMsg("Image uploaded. Save the leader to keep it.");
    } catch (error) {
      setMsg(error instanceof Error ? error.message : "Image upload failed.");
      throw error;
    } finally {
      setUploading(false);
    }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!form.title.trim()) {
      setMsg("Enter the leadership title.");
      return;
    }
    if (!form.category.trim()) {
      setMsg("Enter a leadership group.");
      return;
    }
    if (form.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contactEmail)) {
      setMsg("Enter a valid contact email address.");
      return;
    }
    if (form.contactPhone && !/^\+265\d{9}$/.test(form.contactPhone)) {
      setMsg("Use the Malawi phone format +265 followed by 9 digits.");
      return;
    }
    setSaving(true);
    setMsg(null);
    const previous = editing ? rows.find((row) => row.id === editing) : undefined;
    const replacedImage = previous && previous.imageUrl !== form.imageUrl && isManagedLeadershipImage(previous.imageUrl)
      ? previous.imageUrl
      : "";
    try {
      const response = await fetch(apiUrl(editing ? `/api/admin/leadership/${editing}` : "/api/admin/leadership"), {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ ...form, name: form.name.trim(), title: form.title.trim() }),
      });
      if (!response.ok) {
        setMsg(await responseError(response, "Could not save leadership record."));
        return;
      }
      setFormOpen(false);
      setEditing(null);
      setForm({ ...emptyForm });
      await load();
      const cleanupSucceeded = await cleanupUploads(replacedImage ? [...pendingUploadsRef.current, replacedImage] : [...pendingUploadsRef.current]);
      if (cleanupSucceeded) setMsg(editing ? "Leadership record updated." : "Leadership record added.");
    } catch {
      setMsg("Could not reach the server to save leadership.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(row: Person) {
    if (!confirm("Delete this leader? This cannot be undone.")) return;
    setMsg(null);
    try {
      const response = await fetch(apiUrl(`/api/admin/leadership/${row.id}`), { method: "DELETE", credentials: "include" });
      if (!response.ok) {
        setMsg(await responseError(response, "Could not delete leadership record."));
        return;
      }
      await load();
      const cleaned = await cleanupUploads(isManagedLeadershipImage(row.imageUrl) ? [row.imageUrl] : []);
      if (cleaned) setMsg("Leadership record deleted.");
    } catch {
      setMsg("Could not reach the server to delete leadership record.");
    }
  }

  async function reorder(targetId: string, placeAfter: boolean) {
    if (!draggingId || draggingId === targetId) return;
    const nextRows = [...rows];
    const draggedIndex = nextRows.findIndex((row) => row.id === draggingId);
    if (draggedIndex < 0) return;
    const [dragged] = nextRows.splice(draggedIndex, 1);
    const targetIndex = nextRows.findIndex((row) => row.id === targetId);
    if (targetIndex < 0) return;
    nextRows.splice(targetIndex + (placeAfter ? 1 : 0), 0, dragged);
    setDraggingId(null);
    setMsg(null);
    try {
      const response = await fetch(apiUrl("/api/admin/leadership/reorder"), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ ids: nextRows.map((row) => row.id) }),
      });
      if (!response.ok) {
        setMsg(await responseError(response, "Could not save leadership order."));
        await load();
        return;
      }
      await load();
      setMsg("Leadership order updated.");
    } catch {
      try {
        await load();
      } catch {
        setMsg("Could not save leadership order or reload leadership.");
        return;
      }
      setMsg("Could not reach the server to save leadership order.");
    }
  }

  const categories = useMemo(() => [...new Set(rows.map((row) => row.category).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [rows]);
  const filteredRows = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return rows.filter((row) => {
      const matchesSearch = !query || [row.name, row.title, row.category].some((value) => value.toLocaleLowerCase().includes(query));
      return matchesSearch && (categoryFilter === "all" || row.category === categoryFilter) &&
        (statusFilter === "all" || (statusFilter === "published" ? row.published : !row.published));
    });
  }, [rows, search, categoryFilter, statusFilter]);
  const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const visibleRows = filteredRows.slice((page - 1) * pageSize, page * pageSize);
  useEffect(() => { setPage((value) => Math.min(value, pageCount)); }, [pageCount]);

  const field = (key: keyof PersonForm) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
  };

  return (
    <div className="max-w-6xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold text-white">Leadership</h1>
          <p className="mt-1 text-sm text-stone-400">Manage the leaders and roles shown on the public site.</p>
        </div>
        <Button type="button" onClick={addPerson} className="bg-orange-600 text-white hover:bg-orange-500"><Plus className="size-4" /> Add leader</Button>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <Input aria-label="Search leadership" placeholder="Search name, role, or group…" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} className={inputClass} />
        <select aria-label="Filter by leadership group" value={categoryFilter} onChange={(event) => { setCategoryFilter(event.target.value); setPage(1); }} className="h-10 rounded-md border border-orange-900/50 bg-stone-900/80 px-3 text-white">
          <option value="all">All groups</option>{categories.map((category) => <option key={category} value={category}>{category}</option>)}
        </select>
        <select aria-label="Filter by status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value as StatusFilter); setPage(1); }} className="h-10 rounded-md border border-orange-900/50 bg-stone-900/80 px-3 text-white">
          <option value="all">All statuses</option><option value="published">Published</option><option value="draft">Draft</option>
        </select>
      </div>

      {msg ? <p role="status" className="text-sm text-amber-200/90">{msg}</p> : null}
      {visibleRows.length ? (
        <ul className="divide-y divide-orange-900/40 overflow-hidden rounded-xl border border-orange-900/40 bg-black/20">
          {visibleRows.map((row) => (
            <li
              key={row.id}
              draggable
              onDragStart={(event) => {
                event.dataTransfer.effectAllowed = "move";
                setDraggingId(row.id);
              }}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                void reorder(row.id, event.clientY > event.currentTarget.getBoundingClientRect().top + event.currentTarget.getBoundingClientRect().height / 2);
              }}
              onDragEnd={() => setDraggingId(null)}
              className={`flex items-center justify-between gap-3 px-4 py-3 ${draggingId === row.id ? "opacity-50" : ""}`}
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <GripVertical className="size-4 shrink-0 cursor-grab text-stone-500 active:cursor-grabbing" aria-label="Drag to reorder" />
                <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-stone-800">
                  {row.imageUrl ? <img src={row.imageUrl} alt="" className="size-full object-cover" loading="lazy" /> : <UserRound className="size-7 text-orange-300" aria-hidden />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-white">{getLeadershipDisplayTitle(row.title)}</p>
                  <p className="truncate text-sm text-stone-400">{[row.name ? formatLeaderName(row.name, row.title, row.position) : "", row.category].filter(Boolean).join(" · ")}</p>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <span className={`self-center rounded-full px-2.5 py-1 text-xs font-medium ${row.published ? "bg-green-950/70 text-green-300" : "bg-stone-800 text-stone-300"}`}>{row.published ? "Published" : "Draft"}</span>
                <Button type="button" variant="outline" size="sm" onClick={() => edit(row)}><Pencil className="size-4" /><span className="hidden sm:inline">Edit</span></Button>
                <Button type="button" variant="destructiveOutline" size="sm" onClick={() => void remove(row)}><Trash2 className="size-4" /><span className="hidden sm:inline">Delete</span></Button>
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="rounded-lg border border-orange-900/35 bg-black/20 p-5 text-sm text-stone-400">No leadership records match these filters.</p>}

      {filteredRows.length > 0 ? (
        <nav className="flex items-center justify-between gap-4 text-sm text-stone-400" aria-label="Leadership pages">
          <span>Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filteredRows.length)} of {filteredRows.length}</span>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
            <span className="px-2 text-stone-300">Page {page} of {pageCount}</span>
            <Button type="button" variant="outline" size="sm" disabled={page >= pageCount} onClick={() => setPage((value) => value + 1)}>Next</Button>
          </div>
        </nav>
      ) : null}

      <Dialog open={formOpen} onOpenChange={closeForm}>
        <DialogContent className="admin-modal h-[calc(100dvh-48px)] max-h-[calc(100dvh-48px)] w-[calc(100vw-24px)] overflow-hidden border-orange-900/50 bg-[#21110c] p-4 text-amber-50 sm:max-w-2xl sm:p-6">
          <DialogHeader><DialogTitle className="text-left text-xl text-white">{editing ? "Edit leader" : "Add leader"}</DialogTitle></DialogHeader>
          <form noValidate onSubmit={save} className="admin-modal-form">
            <div className="admin-modal-body space-y-4 overscroll-contain pr-2">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="leadership-title" className="text-amber-100/90">Role<span className="ml-1 text-red-400" aria-hidden="true">*</span></Label>
                  <Input ref={titleInputRef} id="leadership-title" required aria-invalid={Boolean(msg && !form.title.trim())} value={form.title} onChange={field("title")} className={inputClass} placeholder="For example, Church Treasurer" />
                </div>
                <div className="space-y-2"><Label htmlFor="leadership-name" className="text-amber-100/90">Name (optional)</Label><Input id="leadership-name" value={form.name} onChange={field("name")} className={inputClass} /></div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="leadership-category" className="text-amber-100/90">Leadership group<span className="ml-1 text-red-400" aria-hidden="true">*</span></Label>
                  <select id="leadership-category" required value={addingCategory ? addGroupOption : form.category} onChange={(event) => {
                    if (event.target.value === addGroupOption) {
                      setAddingCategory(true);
                      setNewCategory("");
                    } else {
                      setAddingCategory(false);
                      setForm((current) => ({ ...current, category: event.target.value }));
                    }
                  }} className="h-10 w-full rounded-md border border-orange-900/50 bg-stone-900/80 px-3 text-white">
                    {categories.includes(form.category) ? null : <option value={form.category}>{form.category}</option>}
                    {categories.map((category) => <option key={category} value={category}>{category}</option>)}
                    <option value={addGroupOption}>Add new group…</option>
                  </select>
                  {addingCategory ? <div className="flex gap-2">
                    <Input aria-label="New leadership group name" autoFocus value={newCategory} onChange={(event) => setNewCategory(event.target.value)} onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        const value = newCategory.trim();
                        if (value) {
                          setForm((current) => ({ ...current, category: value }));
                          setAddingCategory(false);
                          setNewCategory("");
                        }
                      }
                    }} className={inputClass} placeholder="New group name" />
                    <Button type="button" variant="outline" onClick={() => {
                      const value = newCategory.trim();
                      if (value) {
                        setForm((current) => ({ ...current, category: value }));
                        setAddingCategory(false);
                        setNewCategory("");
                      }
                    }}>Add group</Button>
                  </div> : null}
                </div>
                <div className="space-y-2"><Label htmlFor="leadership-email" className="text-amber-100/90">Contact email</Label><Input id="leadership-email" type="email" value={form.contactEmail} onChange={field("contactEmail")} className={inputClass} /></div>
                <div className="space-y-2"><Label htmlFor="leadership-phone" className="text-amber-100/90">Contact phone</Label><Input id="leadership-phone" type="tel" inputMode="tel" maxLength={13} placeholder="+265 99X XXX XXX" value={form.contactPhone} onChange={field("contactPhone")} className={inputClass} /><p className="text-xs text-stone-400">Use +265 followed by 9 digits.</p></div>
                <label className="flex items-start gap-2 text-sm text-amber-100/90 sm:col-span-2">
                  <input type="checkbox" checked={form.showContactDetails} onChange={(event) => setForm((current) => ({ ...current, showContactDetails: event.target.checked }))} className="mt-1 accent-orange-500" />
                  <span>Show contact details on the public site</span>
                </label>
                <div className="space-y-2 sm:col-span-2">
                  <Label className="text-amber-100/90">Portrait (optional)</Label>
                  <div className="flex flex-wrap items-center gap-3">
                    <ImageUploadEditor
                      accept="image/jpeg,image/png,image/gif,image/webp"
                      aspectRatio={1}
                      disabled={uploading || saving}
                      ariaLabel={form.imageUrl ? "Replace or edit leadership portrait" : "Upload leadership portrait"}
                      onFileReady={uploadImage}
                      className="block min-w-0 flex-1 border-orange-900/50 bg-stone-900/80 text-white file:mr-3 file:rounded-md file:border-0 file:bg-orange-600 file:px-3 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-orange-500"
                    />
                    {form.imageUrl ? <img src={form.imageUrl} alt={form.name ? `Portrait of ${form.name}` : "Leader portrait preview"} className="size-16 rounded-lg object-cover" /> : null}
                    {form.imageUrl ? <Button type="button" variant="outline" size="sm" onClick={() => setForm((current) => ({ ...current, imageUrl: "" }))}>Remove image</Button> : null}
                  </div>
                  <p className="text-xs text-stone-400">Choose a photo, then edit its square crop before uploading. JPG, PNG, GIF, or WebP · up to 10 MB.</p>
                  {uploading ? <div className="space-y-1" role="status"><div className="h-2 overflow-hidden rounded-full bg-stone-800"><div className="h-full bg-orange-500 transition-all" style={{ width: `${uploadProgress}%` }} /></div><p className="text-xs text-stone-400">Uploading… {uploadProgress}%</p></div> : null}
                </div>
              </div>
              {msg ? <p role="alert" className="text-sm text-red-300">{msg}</p> : null}
            </div>
            <DialogFooter className="admin-modal-footer shrink-0 border-t border-orange-900/40 bg-[#21110c] pt-4">
              <Button type="button" variant="outline" onClick={() => closeForm(false)} disabled={saving || uploading}>Cancel</Button>
              <select aria-label="Leadership status" value={form.published ? "published" : "draft"} disabled={saving} onChange={(event) => setForm((current) => ({ ...current, published: event.target.value === "published" }))} className="h-9 rounded-md border border-orange-900/50 bg-stone-900 px-3 text-sm text-white disabled:opacity-50">
                <option value="draft">Draft</option><option value="published">Published</option>
              </select>
              <Button type="submit" disabled={saving || uploading} className="bg-orange-600 text-white hover:bg-orange-500"><Upload className="size-4" />{saving ? "Saving…" : editing ? "Save changes" : form.published ? "Publish leader" : "Save as draft"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
