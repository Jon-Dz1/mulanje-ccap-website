import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { apiUrl } from "@/lib/apiBase";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import ImageUploadEditor from "./ImageUploadEditor";

type InstitutionLeadership = { id?: string; name: string; title: string; position: string; bio: string; contactEmail: string; contactPhone: string; imageUrl: string; published: boolean; sortOrder: number };
type Institution = { id: string; slug: string; name: string; category: "hospital" | "school"; description: string; details: string; imageUrl: string; officeEmail: string; officePhone: string; published: boolean; sortOrder: number; leadership: InstitutionLeadership[] };
type Form = Omit<Institution, "id">;

const emptyLeader: InstitutionLeadership = { name: "", title: "", position: "", bio: "", contactEmail: "", contactPhone: "", imageUrl: "", published: true, sortOrder: 0 };
const empty: Form = { slug: "", name: "", category: "school", description: "", details: "", imageUrl: "", officeEmail: "", officePhone: "", published: true, sortOrder: 0, leadership: [] };

export default function AdminInstitutions() {
  const [rows, setRows] = useState<Institution[]>([]);
  const [form, setForm] = useState<Form>(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch(apiUrl("/api/admin/institutions"), { credentials: "include" });
    if (!response.ok) throw new Error();
    setRows(((await response.json()) as { items: Institution[] }).items);
  }, []);

  useEffect(() => { void load().catch(() => setMsg("Could not load institutions.")); }, [load]);

  const field = (key: keyof Omit<Form, "leadership">) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm((value) => ({ ...value, [key]: event.target.value }));
  };

  function edit(row: Institution) {
    setEditing(row.id);
    setForm({ ...row, leadership: row.leadership.map((person) => ({ ...person })) });
    setMsg(null);
  }

  function reset() { setEditing(null); setForm(empty); }

  function updateLeader(index: number, key: keyof InstitutionLeadership, value: string | boolean) {
    setForm((current) => ({ ...current, leadership: current.leadership.map((person, personIndex) => personIndex === index ? { ...person, [key]: value } : person) }));
  }

  function addLeader() {
    setForm((current) => ({ ...current, leadership: [...current.leadership, { ...emptyLeader, sortOrder: current.leadership.length }] }));
  }

  function removeLeader(index: number) {
    setForm((current) => ({ ...current, leadership: current.leadership.filter((_, personIndex) => personIndex !== index) }));
  }

  async function uploadImage(file: File, target: { kind: "institution" } | { kind: "leader"; index: number }) {
    setUploading(true);
    setMsg(null);
    const body = new FormData();
    body.append("file", file);
    try {
      const response = await fetch(apiUrl("/api/admin/leadership-image-upload"), { method: "POST", credentials: "include", body });
      const result = await response.json().catch(() => ({})) as { url?: string; error?: string };
      if (!response.ok || !result.url) {
        throw new Error(result.error ?? "Image upload failed.");
      }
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
      const message = cause instanceof Error ? cause.message : "Image upload failed. Please check your connection and try again.";
      setMsg(message);
      throw cause instanceof Error ? cause : new Error(message);
    } finally {
      setUploading(false);
    }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (uploading) return;
    setMsg(null);
    const leadership = form.leadership.map((person, index) => ({ ...person, id: undefined, sortOrder: form.leadership.length - index }));
    const response = await fetch(apiUrl(editing ? `/api/admin/institutions/${editing}` : "/api/admin/institutions"), {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ ...form, sortOrder: Number(form.sortOrder), leadership }),
    });
    if (!response.ok) {
      setMsg(((await response.json().catch(() => ({}))) as { error?: string }).error ?? "Save failed.");
      return;
    }
    reset();
    await load();
    setMsg("Saved.");
  }

  async function remove(id: string) {
    if (!confirm("Delete this institution?")) return;
    await fetch(apiUrl(`/api/admin/institutions/${id}`), { method: "DELETE", credentials: "include" });
    await load();
  }

  return <div className="max-w-5xl space-y-8">
    <div><h1 className="text-3xl font-semibold text-white">Institutions</h1><p className="text-sm text-amber-200/75 mt-1">Manage institutions and their public management teams.</p></div>
    <form onSubmit={save} className="rounded-xl border border-orange-900/40 bg-black/25 p-6 space-y-6">
      <div><h2 className="text-lg font-medium text-white">{editing ? "Edit institution" : "Add institution"}</h2><p className="text-sm text-amber-200/70 mt-1">Institution details and leadership cards are saved together.</p></div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-2"><Label className="text-amber-100/90">Name</Label><Input required value={form.name} onChange={field("name")} className="bg-stone-900/80 border-orange-900/50 text-white" /></div>
        <div className="space-y-2"><Label className="text-amber-100/90">Slug</Label><Input required value={form.slug} onChange={field("slug")} className="bg-stone-900/80 border-orange-900/50 text-white" /></div>
        <div className="space-y-2"><Label className="text-amber-100/90">Category</Label><select value={form.category} onChange={field("category")} className="h-10 w-full rounded-md border border-orange-900/50 bg-stone-900/80 px-3 text-white"><option value="hospital">Hospital</option><option value="school">School</option></select></div>
        <div className="space-y-2"><Label className="text-amber-100/90">Image URL or upload image</Label><Input value={form.imageUrl} onChange={field("imageUrl")} className="bg-stone-900/80 border-orange-900/50 text-white" /><ImageUploadEditor accept="image/*" disabled={uploading} ariaLabel="Upload institution image" onFileReady={(file) => uploadImage(file, { kind: "institution" })} className="bg-stone-900/80 border-orange-900/50 text-white file:text-amber-100" /></div>
        <div className="space-y-2"><Label className="text-amber-100/90">Public office email</Label><Input type="email" value={form.officeEmail} onChange={field("officeEmail")} className="bg-stone-900/80 border-orange-900/50 text-white" /></div>
        <div className="space-y-2"><Label className="text-amber-100/90">Public office phone</Label><Input type="tel" value={form.officePhone} onChange={field("officePhone")} className="bg-stone-900/80 border-orange-900/50 text-white" /></div>
        <div className="sm:col-span-2 space-y-2"><Label className="text-amber-100/90">Short description</Label><Textarea required value={form.description} onChange={field("description")} rows={2} className="bg-stone-900/80 border-orange-900/50 text-white" /></div>
        <div className="sm:col-span-2 space-y-2"><Label className="text-amber-100/90">Details</Label><Textarea required value={form.details} onChange={field("details")} rows={4} className="bg-stone-900/80 border-orange-900/50 text-white" /></div>
      </div>
      <label className="flex items-center gap-2 text-sm text-amber-100/90"><input type="checkbox" checked={form.published} onChange={(event) => setForm((value) => ({ ...value, published: event.target.checked }))} /> Published</label>
      <div className="border-t border-orange-900/40 pt-6 space-y-4">
        <div className="flex items-center justify-between gap-4"><div><h3 className="text-lg font-medium text-white">Management team</h3><p className="text-sm text-amber-200/70 mt-1">These cards appear on the public institution page.</p></div><Button type="button" variant="outline" disabled={uploading} onClick={addLeader}><Plus className="size-4 mr-2" /> Add role</Button></div>
        <div className="space-y-4">
          {form.leadership.map((person, index) => <div key={person.id ?? index} className="rounded-lg border border-orange-900/40 bg-stone-900/50 p-4 space-y-4">
            <div className="flex items-center justify-between"><h4 className="font-medium text-white">Role {index + 1}</h4><Button type="button" variant="ghost" size="icon" disabled={uploading} onClick={() => removeLeader(index)} aria-label="Remove role"><Trash2 className="size-4" /></Button></div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2"><Label className="text-amber-100/90">Name</Label><Input value={person.name} onChange={(event) => updateLeader(index, "name", event.target.value)} className="bg-stone-900/80 border-orange-900/50 text-white" placeholder="Name to be confirmed" /></div>
              <div className="space-y-2"><Label className="text-amber-100/90">Title</Label><Input required value={person.title} onChange={(event) => updateLeader(index, "title", event.target.value)} className="bg-stone-900/80 border-orange-900/50 text-white" /></div>
              <div className="space-y-2"><Label className="text-amber-100/90">Position</Label><Input value={person.position} onChange={(event) => updateLeader(index, "position", event.target.value)} className="bg-stone-900/80 border-orange-900/50 text-white" /></div>
              <div className="space-y-2"><Label className="text-amber-100/90">Public contact email</Label><Input type="email" value={person.contactEmail} onChange={(event) => updateLeader(index, "contactEmail", event.target.value)} className="bg-stone-900/80 border-orange-900/50 text-white" /></div>
              <div className="space-y-2"><Label className="text-amber-100/90">Public office phone</Label><Input type="tel" value={person.contactPhone} onChange={(event) => updateLeader(index, "contactPhone", event.target.value)} className="bg-stone-900/80 border-orange-900/50 text-white" /></div>
              <div className="space-y-2"><Label className="text-amber-100/90">Image URL or upload image</Label><Input value={person.imageUrl} onChange={(event) => updateLeader(index, "imageUrl", event.target.value)} className="bg-stone-900/80 border-orange-900/50 text-white" /><ImageUploadEditor accept="image/*" disabled={uploading} ariaLabel={`Upload image for role ${index + 1}`} onFileReady={(file) => uploadImage(file, { kind: "leader", index })} className="bg-stone-900/80 border-orange-900/50 text-white file:text-amber-100" /></div>
              <div className="sm:col-span-2 space-y-2"><Label className="text-amber-100/90">Bio</Label><Textarea value={person.bio} onChange={(event) => updateLeader(index, "bio", event.target.value)} rows={3} className="bg-stone-900/80 border-orange-900/50 text-white" /></div>
            </div>
            <label className="flex items-center gap-2 text-sm text-amber-100/90"><input type="checkbox" checked={person.published} onChange={(event) => updateLeader(index, "published", event.target.checked)} /> Published</label>
          </div>)}
          {form.leadership.length === 0 ? <p className="rounded-lg border border-dashed border-orange-900/50 p-6 text-sm text-amber-200/70">No management roles yet.</p> : null}
        </div>
      </div>
      <div className="flex gap-3"><Button type="submit" disabled={uploading}>{editing ? "Update institution" : "Create institution"}</Button>{editing ? <Button type="button" variant="outline" disabled={uploading} onClick={reset}>Cancel</Button> : null}</div>
      {msg ? <p className="text-sm text-amber-200">{msg}</p> : null}
    </form>
    <div className="space-y-3">{rows.map((row) => <div key={row.id} className="flex items-center justify-between gap-4 rounded-lg border border-orange-900/40 bg-black/25 p-4"><div><p className="font-medium text-white">{row.name}</p><p className="text-sm text-amber-200/70">{row.category} · {row.leadership.length} leadership role{row.leadership.length === 1 ? "" : "s"}</p></div><div className="flex gap-2"><Button type="button" variant="outline" size="icon" onClick={() => edit(row)} aria-label={`Edit ${row.name}`}><Pencil className="size-4" /></Button><Button type="button" variant="ghost" size="icon" onClick={() => remove(row.id)} aria-label={`Delete ${row.name}`}><Trash2 className="size-4" /></Button></div></div>)}</div>
  </div>;
}