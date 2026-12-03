import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Bold, ChevronDown, ChevronUp, GripVertical, Heading2, Heading3, ImagePlus, Italic, List, ListOrdered, Pencil, Plus, Trash2, Underline, Upload, UserRound, X } from "lucide-react";
import { apiUrl, mediaUrl } from "@/lib/apiBase";
import { Button } from "../components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import ImageUploadEditor from "./ImageUploadEditor";
import { institutionCategoryLabel, institutionImageUrl, STANDARD_INSTITUTION_CATEGORIES } from "../lib/institutionCategories";
import { normalizeLeaderName } from "../lib/leaderNames";
import { safeArticleHtml } from "../lib/safeArticleHtml";

type Leader = { id: string; name: string; title: string; imageUrl: string; contactEmail: string; contactPhone: string; showContactDetails: boolean; published: boolean };
type InstitutionLeadership = {
  id?: string;
  sourceLeaderId: string | null;
  name: string;
  title: string;
  position: string;
  contactEmail: string;
  contactPhone: string;
  imageUrl: string;
  showContactDetails: boolean;
  published: boolean;
  sortOrder: number;
};
type Institution = {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  details: string;
  imageUrl: string;
  location: string;
  visitingHours: string;
  websiteUrl: string;
  officeEmail: string;
  officePhone: string;
  published: boolean;
  sortOrder: number;
  leadership: InstitutionLeadership[];
};
type Form = Omit<Institution, "id">;
type StatusFilter = "all" | "published" | "draft";
type FormErrors = Partial<Record<"name" | "category" | "description" | "details" | "officeEmail" | "officePhone", string>>;
const addCategoryOption = "__add_new_category__";
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const malawiPhonePattern = /^\+265(?:[ -]?\d){9}$/;

const emptyLeader: InstitutionLeadership = {
  sourceLeaderId: null,
  name: "",
  title: "",
  position: "",
  contactEmail: "",
  contactPhone: "",
  imageUrl: "",
  showContactDetails: false,
  published: true,
  sortOrder: 0,
};
const empty: Form = {
  slug: "",
  name: "",
  category: "School",
  description: "",
  details: "",
  imageUrl: "",
  location: "",
  visitingHours: "",
  websiteUrl: "",
  officeEmail: "",
  officePhone: "",
  published: true,
  sortOrder: 0,
  leadership: [],
};
const inputClass = "border-orange-900/50 bg-stone-900/80 text-white";
const pageSize = 10;
const maxImageBytes = 10_000_000;

function slugFromName(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100).replace(/-+$/g, "");
}

async function responseError(response: Response, fallback: string) {
  const result = await response.json().catch(() => ({})) as { error?: string; details?: { fieldErrors?: Record<string, string[]> } };
  return Object.values(result.details?.fieldErrors ?? {}).flat()[0] ?? result.error ?? fallback;
}

export default function AdminInstitutions() {
  const [rows, setRows] = useState<Institution[]>([]);
  const [leaders, setLeaders] = useState<Leader[]>([]);
  const [form, setForm] = useState<Form>(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [slugAuto, setSlugAuto] = useState(true);
  const [slugEditorOpen, setSlugEditorOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [newCategory, setNewCategory] = useState("");
  const [addingCategory, setAddingCategory] = useState(false);
  const [reordering, setReordering] = useState(false);
  const detailsEditorRef = useRef<HTMLDivElement>(null);
  const draggedInstitutionId = useRef<string | null>(null);

  useEffect(() => {
    if (!formOpen || !detailsEditorRef.current) return;
    detailsEditorRef.current.innerHTML = safeArticleHtml(form.details);
  }, [formOpen, editing]);

  useEffect(() => {
    if (!formOpen) return;
    const input = document.getElementById("institution-name");
    if (!(input instanceof HTMLInputElement)) return;
    input.focus();
    if (editing) input.setSelectionRange(input.value.length, input.value.length);
  }, [formOpen, editing]);

  const load = useCallback(async () => {
    const [institutionResponse, leadershipResponse] = await Promise.all([
      fetch(apiUrl("/api/admin/institutions"), { credentials: "include" }),
      fetch(apiUrl("/api/admin/leadership"), { credentials: "include" }),
    ]);
    if (!institutionResponse.ok) throw new Error(await responseError(institutionResponse, "Could not load institutions."));
    if (!leadershipResponse.ok) throw new Error(await responseError(leadershipResponse, "Could not load existing leaders."));
    const [institutionData, leadershipData] = await Promise.all([
      institutionResponse.json() as Promise<{ items: Institution[] }>,
      leadershipResponse.json() as Promise<{ items: Leader[] }>,
    ]);
    setRows(institutionData.items);
    setLeaders(leadershipData.items);
  }, []);

  useEffect(() => { void load().catch((error: unknown) => setMsg(error instanceof Error ? error.message : "Could not load institutions.")); }, [load]);

  function addInstitution() {
    setEditing(null);
    setForm({ ...empty, sortOrder: rows.reduce((highest, row) => Math.max(highest, row.sortOrder), 0) + 1, leadership: [] });
    setSlugAuto(true);
    setSlugEditorOpen(false);
    setAddingCategory(false);
    setNewCategory("");
    setFormErrors({});
    setMsg(null);
    setFormOpen(true);
  }

  function edit(row: Institution) {
    setEditing(row.id);
    setForm({
      ...row,
      category: institutionCategoryLabel(row.category, row.slug),
      leadership: row.leadership.map((person) => {
        const normalizedName = normalizeLeaderName(person.name);
        const matchingLeaders = normalizedName ? leaders.filter((leader) => normalizeLeaderName(leader.name) === normalizedName) : [];
        const source = (person.sourceLeaderId ? leaders.find((leader) => leader.id === person.sourceLeaderId) : undefined)
          ?? (matchingLeaders.length === 1 ? matchingLeaders[0] : undefined);
        return {
          ...person,
          sourceLeaderId: source?.id ?? person.sourceLeaderId,
          name: source?.name ?? person.name,
          imageUrl: source?.imageUrl || person.imageUrl,
          contactEmail: source?.contactEmail || person.contactEmail,
          contactPhone: source?.contactPhone || person.contactPhone,
        };
      }),
    });
    setSlugAuto(true);
    setSlugEditorOpen(false);
    setAddingCategory(false);
    setNewCategory("");
    setFormErrors({});
    setMsg(null);
    setFormOpen(true);
  }

  function closeForm(open: boolean) {
    if (!open && (saving || uploading)) return;
    setFormOpen(open);
    if (!open) {
      setEditing(null);
      setForm({ ...empty, leadership: [] });
      setSlugAuto(true);
      setSlugEditorOpen(false);
      setAddingCategory(false);
      setNewCategory("");
      setFormErrors({});
      setMsg(null);
    }
  }

  function handleNameChange(event: React.ChangeEvent<HTMLInputElement>) {
    const name = event.target.value;
    setForm((current) => ({
      ...current,
      name,
      ...(slugAuto ? { slug: slugFromName(name) } : {}),
    }));
    setFormErrors((current) => ({ ...current, name: undefined }));
  }

  function field(key: keyof Omit<Form, "leadership" | "sortOrder" | "slug" | "name">) {
    return (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      setForm((current) => ({ ...current, [key]: event.target.value }));
      if (key === "description" || key === "officeEmail" || key === "officePhone") {
        setFormErrors((current) => ({ ...current, [key]: undefined }));
      }
    };
  }

  function applyNewCategory() {
    const category = newCategory.trim();
    if (!category) {
      setFormErrors((current) => ({ ...current, category: "Enter a category name." }));
      return;
    }
    setForm((current) => ({ ...current, category }));
    setAddingCategory(false);
    setNewCategory("");
    setFormErrors((current) => ({ ...current, category: undefined }));
  }

  function updateLeader(index: number, key: keyof InstitutionLeadership, value: string | boolean) {
    setForm((current) => ({
      ...current,
      leadership: current.leadership.map((person, personIndex) => personIndex === index ? { ...person, [key]: value } : person),
    }));
  }

  function selectLeader(index: number, id: string) {
    const source = leaders.find((leader) => leader.id === id);
    setForm((current) => ({
      ...current,
      leadership: current.leadership.map((person, personIndex) => personIndex === index ? {
        ...person,
        sourceLeaderId: source?.id ?? null,
        name: source?.name ?? "",
        imageUrl: source?.imageUrl ?? "",
        contactEmail: source?.contactEmail ?? "",
        contactPhone: source?.contactPhone ?? "",
      } : person),
    }));
  }

  function addLeader() {
    setForm((current) => ({ ...current, leadership: [...current.leadership, { ...emptyLeader, sortOrder: current.leadership.length }] }));
  }

  function removeLeader(index: number) {
    setForm((current) => ({ ...current, leadership: current.leadership.filter((_, personIndex) => personIndex !== index) }));
  }

  function formatDetails(command: string, value?: string) {
    const editor = detailsEditorRef.current;
    if (!editor) return;
    editor.focus();
    document.execCommand(command, false, value);
    setForm((current) => ({ ...current, details: safeArticleHtml(editor.innerHTML) }));
    setFormErrors((current) => ({ ...current, details: undefined }));
  }

  function validateContactField(key: "officeEmail" | "officePhone", value: string) {
    const invalid = key === "officeEmail"
      ? Boolean(value.trim()) && !emailPattern.test(value.trim())
      : Boolean(value.trim()) && !malawiPhonePattern.test(value.trim());
    setFormErrors((current) => ({
      ...current,
      [key]: invalid ? key === "officeEmail" ? "Enter a valid email address." : "Use a Malawi number in +265 format." : undefined,
    }));
  }

  async function reorderRows(fromId: string, toId: string) {
    if (reordering || fromId === toId) return;
    const visibleIds = visibleRows.map((row) => row.id);
    const fromIndex = visibleIds.indexOf(fromId);
    const toIndex = visibleIds.indexOf(toId);
    if (fromIndex < 0 || toIndex < 0) return;

    const reorderedVisibleIds = [...visibleIds];
    reorderedVisibleIds.splice(toIndex, 0, ...reorderedVisibleIds.splice(fromIndex, 1));
    const visibleIdSet = new Set(visibleIds);
    const positions = rows.flatMap((row, index) => visibleIdSet.has(row.id) ? [index] : []);
    const ids = rows.map((row) => row.id);
    positions.forEach((position, index) => { ids[position] = reorderedVisibleIds[index]; });
    const rowById = new Map(rows.map((row) => [row.id, row]));
    const originalRows = rows;
    const nextRows = ids.map((id, index) => ({ ...rowById.get(id)!, sortOrder: ids.length - index }));
    setRows(nextRows);
    setReordering(true);
    setMsg(null);
    try {
      const response = await fetch(apiUrl("/api/admin/institutions/reorder"), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ ids }),
      });
      if (!response.ok) throw new Error(await responseError(response, "Could not reorder institutions."));
    } catch (error) {
      setRows(originalRows);
      setMsg(error instanceof Error ? error.message : "Could not reorder institutions.");
    } finally {
      setReordering(false);
    }
  }

  async function uploadImage(file: File, target: { kind: "institution" } | { kind: "leader"; index: number }) {
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      const error = new Error("Choose a JPG or PNG image.");
      setMsg(error.message);
      throw error;
    }
    if (file.size > maxImageBytes) {
      const error = new Error("Images must be 10 MB or smaller.");
      setMsg(error.message);
      throw error;
    }
    setUploading(true);
    setMsg(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch(apiUrl("/api/admin/leadership-image-upload"), { method: "POST", credentials: "include", body });
      const result = await response.json().catch(() => ({})) as { url?: string; error?: string };
      if (!response.ok || !result.url) throw new Error(result.error ?? "Image upload failed.");
      const imageUrl = result.url;
      if (target.kind === "institution") {
        setForm((current) => ({ ...current, imageUrl }));
      } else {
        setForm((current) => ({
          ...current,
          leadership: current.leadership.map((person, index) => index === target.index ? { ...person, imageUrl } : person),
        }));
      }
      setMsg("Image uploaded. Save the institution to keep it.");
    } catch (cause) {
      const error = cause instanceof Error ? cause : new Error("Image upload failed. Please try again.");
      setMsg(error.message);
      throw error;
    } finally {
      setUploading(false);
    }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (uploading || saving) return;
    const errors: FormErrors = {};
    if (!form.name.trim()) errors.name = "Enter an institution name.";
    if (!form.category.trim()) errors.category = "Choose or enter a category.";
    if (!form.description.trim()) errors.description = "Enter a short description.";
    const detailsText = document.createElement("div");
    detailsText.innerHTML = safeArticleHtml(form.details);
    if (!detailsText.textContent?.trim()) errors.details = "Enter institution details.";
    if (form.officeEmail.trim() && !emailPattern.test(form.officeEmail.trim())) errors.officeEmail = "Enter a valid email address.";
    if (form.officePhone.trim() && !malawiPhonePattern.test(form.officePhone.trim())) errors.officePhone = "Use a Malawi number in +265 format.";
    setFormErrors(errors);
    if (Object.keys(errors).length) {
      setMsg("Please complete the required fields.");
      return;
    }
    if (addingCategory) {
      setFormErrors((current) => ({ ...current, category: "Add the new category or cancel it first." }));
      setMsg("Please complete the required fields.");
      return;
    }
    setSaving(true);
    setMsg(null);
    const baseSlug = slugFromName(form.name);
    const slug = form.slug || baseSlug;
    const leadership = form.leadership.map((person, index) => ({ ...person, id: undefined, sortOrder: form.leadership.length - index }));
    try {
      const response = await fetch(apiUrl(editing ? `/api/admin/institutions/${editing}` : "/api/admin/institutions"), {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ ...form, name: form.name.trim(), category: form.category.trim(), description: form.description.trim(), details: safeArticleHtml(form.details), officeEmail: form.officeEmail.trim(), officePhone: form.officePhone.trim(), slug, sortOrder: Number(form.sortOrder), leadership }),
      });
      if (!response.ok) {
        setMsg(await responseError(response, "Could not save institution."));
        return;
      }
      setFormOpen(false);
      setEditing(null);
      setForm({ ...empty, leadership: [] });
      await load();
      setMsg(editing ? "Institution updated." : "Institution added.");
    } catch (error) {
      setMsg(error instanceof Error ? error.message : "Could not reach the server to save the institution.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(row: Institution) {
    if (!confirm("Delete this institution? Its management team will be removed too.")) return;
    setMsg(null);
    try {
      const response = await fetch(apiUrl(`/api/admin/institutions/${row.id}`), { method: "DELETE", credentials: "include" });
      if (!response.ok) throw new Error(await responseError(response, "Could not delete institution."));
      await load();
      setMsg("Institution deleted.");
    } catch (error) {
      setMsg(error instanceof Error ? error.message : "Could not delete institution.");
    }
  }

  const filteredRows = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return rows.filter((row) => {
      const matchesSearch = !query || row.name.toLocaleLowerCase().includes(query);
      const matchesCategory = categoryFilter === "all" || institutionCategoryLabel(row.category, row.slug).toLocaleLowerCase() === categoryFilter.toLocaleLowerCase();
      const matchesStatus = statusFilter === "all" || row.published === (statusFilter === "published");
      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [rows, search, categoryFilter, statusFilter]);
  const categoryOptions = useMemo(() => {
    const additional = rows.map((row) => institutionCategoryLabel(row.category, row.slug));
    return [...new Set([...STANDARD_INSTITUTION_CATEGORIES, ...additional])];
  }, [rows]);
  const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const visibleRows = filteredRows.slice((page - 1) * pageSize, page * pageSize);
  const imagePreviewUrl = institutionImageUrl(form.imageUrl, form.slug);
  useEffect(() => { setPage((current) => Math.min(current, pageCount)); }, [pageCount]);

  return <div className="max-w-5xl space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-3xl font-semibold text-white">Institutions</h1>
        <p className="mt-1 text-sm text-stone-400">Manage schools, hospitals, and their management teams. Drag rows or use the arrow controls to reorder.</p>
      </div>
      <Button type="button" onClick={addInstitution} className="bg-orange-600 text-white hover:bg-orange-500"><Plus className="size-4" aria-hidden /> Add institution</Button>
    </header>

    <div className="grid gap-3 sm:grid-cols-3">
      <Input aria-label="Search institutions" placeholder="Search institutions…" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} className={inputClass} />
      <select aria-label="Filter by institution category" value={categoryFilter} onChange={(event) => { setCategoryFilter(event.target.value); setPage(1); }} className="h-10 rounded-md border border-orange-900/50 bg-stone-900/80 px-3 text-white">
        <option value="all">All categories</option>{categoryOptions.map((category) => <option key={category} value={category}>{category}</option>)}
      </select>
      <select aria-label="Filter by publication status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value as StatusFilter); setPage(1); }} className="h-10 rounded-md border border-orange-900/50 bg-stone-900/80 px-3 text-white">
        <option value="all">All statuses</option><option value="published">Published</option><option value="draft">Draft</option>
      </select>
    </div>

    {msg ? <p role="status" className="text-sm text-amber-200/90">{msg}</p> : null}
    {visibleRows.length ? (
      <ul className="divide-y divide-orange-900/40 overflow-hidden rounded-xl border border-orange-900/40 bg-black/20">
        {visibleRows.map((row, index) => (
          <li
            key={row.id}
            onDragOver={(event) => { if (draggedInstitutionId.current) event.preventDefault(); }}
            onDrop={(event) => {
              event.preventDefault();
              const fromId = draggedInstitutionId.current;
              draggedInstitutionId.current = null;
              if (fromId) void reorderRows(fromId, row.id);
            }}
            className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 sm:grid-cols-[4rem_minmax(0,1fr)_auto_auto] sm:gap-4"
          >
            <div className="relative flex size-14 items-center justify-center rounded-md bg-orange-950/70 text-orange-200/60" aria-hidden>
              <ImagePlus className="size-5" />
              {institutionImageUrl(row.imageUrl, row.slug) ? <img src={institutionImageUrl(row.imageUrl, row.slug)} alt="" className="absolute inset-0 size-14 rounded-md bg-stone-900 object-cover" loading="lazy" onError={(event) => { event.currentTarget.style.display = "none"; }} /> : null}
            </div>
            <div className="min-w-0">
              <p className="truncate font-medium text-white">{row.name}</p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-orange-950/70 px-2.5 py-1 text-xs font-medium text-orange-200">{institutionCategoryLabel(row.category, row.slug)}</span>
                <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${row.published ? "bg-green-950/70 text-green-300" : "bg-stone-800 text-stone-300"}`}>{row.published ? "Published" : "Draft"}</span>
                {row.leadership.length ? <span className="text-xs text-stone-400">{row.leadership.length} {row.leadership.length === 1 ? "role" : "roles"}</span> : null}
              </div>
            </div>
            <div className="col-span-3 flex justify-end gap-2 sm:col-span-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                draggable={!reordering}
                disabled={reordering}
                aria-label={`Drag to reorder ${row.name}`}
                title="Drag to reorder"
                onDragStart={(event) => {
                  draggedInstitutionId.current = row.id;
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", row.id);
                }}
                onDragEnd={() => { draggedInstitutionId.current = null; }}
              ><GripVertical className="size-4" aria-hidden /></Button>
              <Button type="button" variant="ghost" size="icon" aria-label={`Move ${row.name} up`} title="Move up" disabled={reordering || index === 0} onClick={() => void reorderRows(row.id, visibleRows[index - 1].id)}><ChevronUp className="size-4" aria-hidden /></Button>
              <Button type="button" variant="ghost" size="icon" aria-label={`Move ${row.name} down`} title="Move down" disabled={reordering || index === visibleRows.length - 1} onClick={() => void reorderRows(row.id, visibleRows[index + 1].id)}><ChevronDown className="size-4" aria-hidden /></Button>
              <Button type="button" variant="outline" size="sm" title={`Edit ${row.name}`} onClick={() => edit(row)}><Pencil className="size-4" aria-hidden /> Edit</Button>
              <Button type="button" variant="destructiveOutline" size="sm" title={`Delete ${row.name}`} onClick={() => void remove(row)}><Trash2 className="size-4" aria-hidden /> Delete</Button>
            </div>
          </li>
        ))}
      </ul>
    ) : <p className="rounded-lg border border-orange-900/35 bg-black/20 p-5 text-sm text-stone-400">No institutions match these filters.</p>}

    {filteredRows.length > 0 && pageCount > 1 ? (
      <nav className="flex items-center justify-between gap-4 text-sm text-stone-400" aria-label="Institution pages">
        <span>Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filteredRows.length)} of {filteredRows.length}</span>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
          <span className="px-2 text-stone-300">Page {page} of {pageCount}</span>
          <Button type="button" variant="outline" size="sm" disabled={page >= pageCount} onClick={() => setPage((value) => value + 1)}>Next</Button>
        </div>
      </nav>
    ) : null}

    <Dialog open={formOpen} onOpenChange={closeForm}>
      <DialogContent className="admin-modal h-[calc(100dvh-32px)] max-h-[calc(100dvh-32px)] w-[calc(100vw-24px)] overflow-hidden border-orange-900/50 bg-[#21110c] p-4 text-amber-50 sm:max-w-4xl sm:p-6">
        <DialogHeader><DialogTitle className="text-left text-xl text-white">{editing ? "Edit institution" : "Add institution"}</DialogTitle></DialogHeader>
        <form noValidate onSubmit={save} className="admin-modal-form">
          <div className="admin-modal-body space-y-5 overscroll-contain pr-2">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="institution-name" className="text-amber-100/90">Name<span className="ml-1 text-red-400" aria-hidden="true">*</span></Label>
                <Input id="institution-name" required aria-invalid={Boolean(formErrors.name)} value={form.name} onChange={handleNameChange} className={inputClass} />
                {formErrors.name ? <p role="alert" className="text-sm text-red-400">{formErrors.name}</p> : null}
              </div>
              <div className="space-y-2 sm:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-400">
                  <span>Link: /institutions/{form.slug || "your-slug"}</span>
                  <button type="button" className="text-amber-200 underline underline-offset-2 hover:text-white" aria-expanded={slugEditorOpen} onClick={() => setSlugEditorOpen((open) => !open)}>{slugEditorOpen ? "Hide link" : "Edit link"}</button>
                </div>
                {slugEditorOpen ? <div className="space-y-2">
                  <Label htmlFor="institution-slug" className="text-amber-100/90">URL slug<span className="ml-1 text-red-400" aria-hidden="true">*</span></Label>
                  <Input id="institution-slug" required pattern="[a-z0-9-]+" maxLength={100} value={form.slug} onChange={(event) => { setSlugAuto(false); setForm((current) => ({ ...current, slug: event.target.value })); }} className={inputClass} />
                </div> : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="institution-category" className="text-amber-100/90">Category<span className="ml-1 text-red-400" aria-hidden="true">*</span></Label>
                <select id="institution-category" required aria-invalid={Boolean(formErrors.category)} value={addingCategory ? addCategoryOption : form.category} onChange={(event) => {
                  if (event.target.value === addCategoryOption) {
                    setAddingCategory(true);
                    setNewCategory("");
                    return;
                  }
                  setAddingCategory(false);
                  setForm((current) => ({ ...current, category: event.target.value }));
                  setFormErrors((current) => ({ ...current, category: undefined }));
                }} className="h-10 w-full rounded-md border border-orange-900/50 bg-stone-900/80 px-3 text-white">
                  {categoryOptions.map((category) => <option key={category} value={category}>{category}</option>)}
                  {form.category && !categoryOptions.includes(form.category) ? <option value={form.category}>{form.category}</option> : null}
                  <option value={addCategoryOption}>Add new category…</option>
                </select>
                {addingCategory ? <div className="flex gap-2">
                  <Input aria-label="New institution category" autoFocus value={newCategory} onChange={(event) => setNewCategory(event.target.value)} onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      applyNewCategory();
                    }
                  }} className={inputClass} placeholder="New category name" />
                  <Button type="button" variant="outline" onClick={applyNewCategory}>Add category</Button>
                  <Button type="button" variant="ghost" onClick={() => setAddingCategory(false)}>Cancel</Button>
                </div> : null}
                {formErrors.category ? <p role="alert" className="text-sm text-red-400">{formErrors.category}</p> : null}
              </div>
              <div className="space-y-2">
                <Label className="text-amber-100/90">Institution photo</Label>
                <ImageUploadEditor accept="image/jpeg,image/png" disabled={uploading || saving} ariaLabel="Upload institution photo" onFileReady={(file) => uploadImage(file, { kind: "institution" })} className={`${inputClass} file:mr-3 file:rounded-md file:border-0 file:bg-orange-600 file:px-3 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-orange-500`} />
                <p className="text-xs text-stone-400">JPG or PNG, max 10 MB</p>
                {imagePreviewUrl ? <div className="flex items-center gap-3">
                  <img src={imagePreviewUrl} alt="Institution photo preview" className="size-16 rounded-md object-cover" />
                  {form.imageUrl ? <Button type="button" variant="outline" size="sm" onClick={() => setForm((current) => ({ ...current, imageUrl: "" }))}><X className="size-4" aria-hidden /> Use default photo</Button> : <span className="text-xs text-stone-400">Using the bundled institution photo.</span>}
                </div> : null}
              </div>
              <div className="space-y-2"><Label htmlFor="institution-location" className="text-amber-100/90">Location or address</Label><Input id="institution-location" value={form.location} onChange={field("location")} className={inputClass} placeholder="Street, area, town" /></div>
              <div className="space-y-2"><Label htmlFor="institution-hours" className="text-amber-100/90">{form.category.toLowerCase() === "hospital" ? "Visiting hours" : "Opening / visiting hours"}</Label><Input id="institution-hours" value={form.visitingHours} onChange={field("visitingHours")} className={inputClass} placeholder="e.g. Monday-Friday, 8:00-16:00" /></div>
              <div className="space-y-2"><Label htmlFor="institution-website" className="text-amber-100/90">Website or Facebook link (optional)</Label><Input id="institution-website" type="url" value={form.websiteUrl} onChange={field("websiteUrl")} className={inputClass} placeholder="https://…" /></div>
              <div className="space-y-2">
                <Label htmlFor="institution-email" className="text-amber-100/90">Public office email</Label>
                <Input id="institution-email" type="email" aria-invalid={Boolean(formErrors.officeEmail)} value={form.officeEmail} onChange={field("officeEmail")} onBlur={(event) => validateContactField("officeEmail", event.target.value)} className={inputClass} />
                {formErrors.officeEmail ? <p role="alert" className="text-sm text-red-400">{formErrors.officeEmail}</p> : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="institution-phone" className="text-amber-100/90">Public office phone</Label>
                <Input id="institution-phone" type="tel" aria-invalid={Boolean(formErrors.officePhone)} value={form.officePhone} onChange={field("officePhone")} onBlur={(event) => validateContactField("officePhone", event.target.value)} className={inputClass} placeholder="+265 999 123 456" />
                {formErrors.officePhone ? <p role="alert" className="text-sm text-red-400">{formErrors.officePhone}</p> : null}
              </div>
              <div className="space-y-2 sm:col-span-2">
                <div className="flex items-center justify-between gap-3"><Label htmlFor="institution-description" className="text-amber-100/90">Short description<span className="ml-1 text-red-400" aria-hidden="true">*</span></Label><span className="text-xs text-stone-400">{Math.min(form.description.length, 160)} / 160</span></div>
                <Textarea id="institution-description" required maxLength={160} aria-invalid={Boolean(formErrors.description)} value={form.description} onChange={field("description")} rows={2} className={inputClass} />
                {formErrors.description ? <p role="alert" className="text-sm text-red-400">{formErrors.description}</p> : null}
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label id="institution-details-label" htmlFor="institution-details" className="text-amber-100/90">Details<span className="ml-1 text-red-400" aria-hidden="true">*</span></Label>
                <div className="flex flex-wrap gap-1 rounded-t-md border border-orange-900/50 bg-stone-950/80 p-2" role="toolbar" aria-label="Details formatting">
                  <Button type="button" variant="outline" size="sm" title="Bold" aria-label="Bold" onMouseDown={(event) => event.preventDefault()} onClick={() => formatDetails("bold")}><Bold className="size-4" aria-hidden /></Button>
                  <Button type="button" variant="outline" size="sm" title="Italic" aria-label="Italic" onMouseDown={(event) => event.preventDefault()} onClick={() => formatDetails("italic")}><Italic className="size-4" aria-hidden /></Button>
                  <Button type="button" variant="outline" size="sm" title="Underline" aria-label="Underline" onMouseDown={(event) => event.preventDefault()} onClick={() => formatDetails("underline")}><Underline className="size-4" aria-hidden /></Button>
                  <Button type="button" variant="outline" size="sm" title="Heading 2" aria-label="Heading 2" onMouseDown={(event) => event.preventDefault()} onClick={() => formatDetails("formatBlock", "h2")}><Heading2 className="size-4" aria-hidden /></Button>
                  <Button type="button" variant="outline" size="sm" title="Heading 3" aria-label="Heading 3" onMouseDown={(event) => event.preventDefault()} onClick={() => formatDetails("formatBlock", "h3")}><Heading3 className="size-4" aria-hidden /></Button>
                  <Button type="button" variant="outline" size="sm" title="Bulleted list" aria-label="Bulleted list" onMouseDown={(event) => event.preventDefault()} onClick={() => formatDetails("insertUnorderedList")}><List className="size-4" aria-hidden /></Button>
                  <Button type="button" variant="outline" size="sm" title="Numbered list" aria-label="Numbered list" onMouseDown={(event) => event.preventDefault()} onClick={() => formatDetails("insertOrderedList")}><ListOrdered className="size-4" aria-hidden /></Button>
                </div>
                <div
                  id="institution-details"
                  ref={detailsEditorRef}
                  contentEditable
                  suppressContentEditableWarning
                  role="textbox"
                  aria-labelledby="institution-details-label"
                  aria-multiline="true"
                  aria-required="true"
                  aria-invalid={Boolean(formErrors.details)}
                  onInput={(event) => {
                    setForm((current) => ({ ...current, details: safeArticleHtml(event.currentTarget.innerHTML) }));
                    setFormErrors((current) => ({ ...current, details: undefined }));
                  }}
                  onPaste={(event) => {
                    event.preventDefault();
                    const editor = detailsEditorRef.current;
                    if (!editor) return;
                    const clipboard = event.clipboardData.getData("text/html") || event.clipboardData.getData("text/plain");
                    editor.focus();
                    document.execCommand("insertHTML", false, safeArticleHtml(clipboard));
                    setForm((current) => ({ ...current, details: safeArticleHtml(editor.innerHTML) }));
                    setFormErrors((current) => ({ ...current, details: undefined }));
                  }}
                  className={`${inputClass} min-h-40 rounded-md rounded-t-none border p-3 text-sm leading-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 [&_div]:mb-2 [&_h2]:mb-2 [&_h2]:mt-4 [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:mb-2 [&_h3]:mt-3 [&_h3]:text-lg [&_h3]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_ol_li]:list-decimal [&_ol]:my-2 [&_ol]:pl-5 [&_p]:mb-2 [&_ul]:my-2 [&_ul]:pl-5 ${formErrors.details ? "border-red-500" : "border-orange-900/50"}`}
                />
                {formErrors.details ? <p role="alert" className="text-sm text-red-400">{formErrors.details}</p> : null}
              </div>
            </div>

            <section className="space-y-4 border-t border-orange-900/40 pt-5">
              <div className="flex items-center justify-between gap-4">
                <div><h3 className="text-lg font-medium text-white">Management team</h3><p className="mt-1 text-xs text-stone-400">Link an existing leader to keep their name and photo up to date, or add someone just for this institution.</p></div>
                <Button type="button" variant="outline" onClick={addLeader} disabled={uploading || saving}><Plus className="size-4" aria-hidden /> Add role</Button>
              </div>
              <div className="space-y-4">
                {form.leadership.map((person, index) => {
                  const linkedLeader = person.sourceLeaderId ? leaders.find((leader) => leader.id === person.sourceLeaderId) : undefined;
                  return <div key={person.id ?? index} className="space-y-4 rounded-lg border border-orange-900/40 bg-stone-900/50 p-4">
                    <div className="flex items-center justify-between"><h4 className="font-medium text-white">Role {index + 1}</h4><Button type="button" variant="ghost" size="icon" disabled={uploading || saving} onClick={() => removeLeader(index)} aria-label={`Remove role ${index + 1}`}><Trash2 className="size-4" /></Button></div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2"><Label className="text-amber-100/90">Role<span className="ml-1 text-red-400" aria-hidden="true">*</span></Label><Input required value={person.title} onChange={(event) => updateLeader(index, "title", event.target.value)} className={inputClass} placeholder="e.g. Hospital director" /></div>
                      <div className="space-y-2">
                        <Label htmlFor={`institution-leader-${index}`} className="text-amber-100/90">Person</Label>
                        <select id={`institution-leader-${index}`} value={person.sourceLeaderId ?? ""} onChange={(event) => selectLeader(index, event.target.value)} className="h-10 w-full rounded-md border border-orange-900/50 bg-stone-900/80 px-3 text-white">
                          <option value="">Add new person here</option>
                          {leaders.map((leader) => <option key={leader.id} value={leader.id}>{leader.name || leader.title}</option>)}
                        </select>
                        {linkedLeader ? <p className="text-xs text-stone-400">Linked to Leadership. Update their details on the Leadership page.</p> : null}
                      </div>
                      <div className="space-y-2">
                        <Label className="text-amber-100/90">Name</Label>
                        {linkedLeader
                          ? <p className="flex h-10 items-center rounded-md border border-orange-900/40 bg-black/20 px-3 text-sm text-white">{linkedLeader.name || "Name not set"}</p>
                          : <Input value={person.name} onChange={(event) => updateLeader(index, "name", event.target.value)} className={inputClass} placeholder="Name to be confirmed" />}
                      </div>
                      <div className="space-y-2">
                        <Label className="text-amber-100/90">Photo (optional)</Label>
                        {linkedLeader?.imageUrl
                          ? <div className="flex h-10 items-center gap-2 text-sm text-stone-300">{linkedLeader.imageUrl ? <img src={mediaUrl(linkedLeader.imageUrl)} alt="" className="size-9 rounded object-cover" /> : <UserRound className="size-5 text-stone-500" aria-hidden />} Uses the linked leader’s photo</div>
                          : <ImageUploadEditor accept="image/jpeg,image/png" disabled={uploading || saving} ariaLabel={`Upload photo for role ${index + 1}`} onFileReady={(file) => uploadImage(file, { kind: "leader", index })} className={inputClass} />}
                        {person.imageUrl && !linkedLeader?.imageUrl ? <div className="flex items-center gap-3"><img src={mediaUrl(person.imageUrl)} alt={`Photo preview for role ${index + 1}`} className="size-12 rounded-md object-cover" /><Button type="button" variant="outline" size="sm" onClick={() => updateLeader(index, "imageUrl", "")}><X className="size-4" aria-hidden /> Remove photo</Button></div> : null}
                      </div>
                      <div className="space-y-2"><Label className="text-amber-100/90">Contact email (optional)</Label>{linkedLeader ? <p className="flex h-10 items-center rounded-md border border-orange-900/40 bg-black/20 px-3 text-sm text-white">{linkedLeader.contactEmail || "Not set"}</p> : <Input type="email" value={person.contactEmail} onChange={(event) => updateLeader(index, "contactEmail", event.target.value)} className={inputClass} />}</div>
                      <div className="space-y-2"><Label className="text-amber-100/90">Contact phone (optional)</Label>{linkedLeader ? <p className="flex h-10 items-center rounded-md border border-orange-900/40 bg-black/20 px-3 text-sm text-white">{linkedLeader.contactPhone || "Not set"}</p> : <Input type="tel" value={person.contactPhone} onChange={(event) => updateLeader(index, "contactPhone", event.target.value)} className={inputClass} />}</div>
                      <div className="space-y-2 sm:col-span-2"><Label className="text-amber-100/90">Position / responsibilities (optional)</Label><Input value={person.position} onChange={(event) => updateLeader(index, "position", event.target.value)} className={inputClass} /></div>
                    </div>
                    <label className="flex items-start gap-2 text-sm text-amber-100/90">
                      <input type="checkbox" checked={person.showContactDetails} onChange={(event) => updateLeader(index, "showContactDetails", event.target.checked)} className="mt-1 accent-orange-500" />
                      <span>Show contact details on the public site</span>
                    </label>
                  </div>;
                })}
                {form.leadership.length === 0 ? <p className="rounded-lg border border-dashed border-orange-900/50 p-6 text-sm text-amber-200/70">No management roles yet.</p> : null}
              </div>
            </section>
            {msg ? <p role="alert" className="text-sm text-red-300">{msg}</p> : null}
          </div>
          <DialogFooter className="admin-modal-footer shrink-0 border-t border-orange-900/40 bg-[#21110c] pt-4">
            <Button type="button" variant="outline" onClick={() => closeForm(false)} disabled={saving || uploading}>Cancel</Button>
            <select aria-label="Institution status" value={form.published ? "published" : "draft"} disabled={saving} onChange={(event) => setForm((current) => ({ ...current, published: event.target.value === "published" }))} className="h-9 rounded-md border border-orange-900/50 bg-stone-900 px-3 text-sm text-white disabled:opacity-50">
              <option value="draft">{editing ? "Draft" : "Save as draft"}</option><option value="published">{editing ? "Published" : "Publish now"}</option>
            </select>
            <Button type="submit" disabled={saving || uploading} className="bg-orange-600 text-white hover:bg-orange-500"><Upload className="size-4" aria-hidden />{saving ? "Saving…" : editing ? "Save changes" : form.published ? "Publish institution" : "Save as draft"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  </div>;
}
