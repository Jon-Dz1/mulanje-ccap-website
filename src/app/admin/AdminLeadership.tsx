import { useCallback, useEffect, useState } from "react";
import { Pencil, Trash2, Upload } from "lucide-react";
import { apiUrl } from "@/lib/apiBase";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import ImageUploadEditor from "./ImageUploadEditor";

type Person = { id: string; name: string; title: string; position: string; category: string; imageUrl: string; bio: string; contactEmail: string; contactPhone: string; published: boolean; sortOrder: number };
type PersonForm = Omit<Person, "id">;
const emptyForm: PersonForm = { name: "", title: "", position: "", category: "Spiritual & Governing Leadership", imageUrl: "", bio: "", contactEmail: "", contactPhone: "", published: true, sortOrder: 0 };

export default function AdminLeadership() {
  const [rows, setRows] = useState<Person[]>([]);
  const [form, setForm] = useState<PersonForm>(emptyForm);
  const [editing, setEditing] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const load = useCallback(async () => { const response = await fetch(apiUrl("/api/admin/leadership"), { credentials: "include" }); if (!response.ok) throw new Error("load"); setRows(((await response.json()) as { items: Person[] }).items); }, []);
  useEffect(() => { void load().catch(() => setMsg("Could not load leadership.")); }, [load]);
  function edit(row: Person) { setEditing(row.id); setForm({ ...row }); setMsg(null); }
  function reset() { setEditing(null); setForm(emptyForm); }
  async function save(event: React.FormEvent) { event.preventDefault(); setMsg(null); const response = await fetch(apiUrl(editing ? `/api/admin/leadership/${editing}` : "/api/admin/leadership"), { method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify(form) }); if (!response.ok) { setMsg(((await response.json().catch(() => ({}))) as { error?: string }).error ?? "Save failed."); return; } reset(); await load(); setMsg("Saved."); }
  async function remove(id: string) { if (!confirm("Delete this leadership record?")) return; await fetch(apiUrl(`/api/admin/leadership/${id}`), { method: "DELETE", credentials: "include" }); await load(); }
  async function uploadImage(file: File) {
    setUploading(true);
    setMsg(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch(apiUrl("/api/admin/leadership-image-upload"), { method: "POST", credentials: "include", body });
      const result = await response.json().catch(() => ({})) as { url?: string; error?: string };
      if (!response.ok || !result.url) throw new Error(result.error ?? "Upload failed.");
      setForm((value) => ({ ...value, imageUrl: result.url! }));
      setMsg("Image uploaded. Save the leader to keep it.");
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Upload failed.";
      setMsg(message);
      throw cause instanceof Error ? cause : new Error(message);
    } finally {
      setUploading(false);
    }
  }
  const field = (key: keyof PersonForm) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((current) => ({ ...current, [key]: event.target.value }));
  return <div className="max-w-5xl space-y-8"><div><h1 className="text-3xl font-semibold text-white">Leadership</h1><p className="text-sm text-amber-200/75 mt-1">Manage spiritual, governing, financial, ministry, and parish contacts displayed publicly.</p></div><form onSubmit={save} className="rounded-xl border border-orange-900/40 bg-black/25 p-6 space-y-4"><h2 className="text-lg font-medium text-white">{editing ? "Edit leader" : "Add leader"}</h2><div className="grid sm:grid-cols-2 gap-4"><div className="space-y-2 sm:col-span-2"><Label className="text-amber-100/90">Leadership group</Label><Input required value={form.category} onChange={field("category")} className="bg-stone-900/80 border-orange-900/50 text-white" /></div>{(["name", "title", "position", "contactEmail", "contactPhone"] as const).map((key) => <div key={key} className="space-y-2"><Label className="text-amber-100/90">{key === "contactEmail" ? "Contact email" : key === "contactPhone" ? "Contact phone" : key[0].toUpperCase() + key.slice(1)}</Label><Input type={key === "contactEmail" ? "email" : "text"} required={key === "title"} value={form[key]} onChange={field(key)} className="bg-stone-900/80 border-orange-900/50 text-white" /></div>)}<div className="space-y-2"><Label className="text-amber-100/90">Image URL</Label><Input value={form.imageUrl} onChange={field("imageUrl")} className="bg-stone-900/80 border-orange-900/50 text-white" /><ImageUploadEditor accept="image/*" disabled={uploading} ariaLabel="Upload leader image" onFileReady={(file) => uploadImage(file)} className="bg-stone-900/80 border-orange-900/50 text-white file:text-amber-100" /></div><div className="sm:col-span-2 space-y-2"><Label className="text-amber-100/90">Bio / responsibilities</Label><Textarea value={form.bio} onChange={field("bio")} rows={3} className="bg-stone-900/80 border-orange-900/50 text-white" /></div></div><label className="flex items-center gap-2 text-sm text-amber-100/90"><input type="checkbox" checked={form.published} onChange={(event) => setForm((current) => ({ ...current, published: event.target.checked }))} /> Published on public site</label>{msg ? <p className="text-sm text-amber-200/90">{msg}</p> : null}<div className="flex gap-2"><Button type="submit" disabled={uploading} className="bg-orange-600 hover:bg-orange-500 text-white"><Upload className="size-4" />{editing ? "Update leader" : "Add leader"}</Button>{editing ? <Button type="button" variant="outline" onClick={reset}>Cancel</Button> : null}</div></form><div className="space-y-3"><h2 className="text-lg font-medium text-white">Published and draft records</h2><ul className="space-y-3">{rows.map((row) => <li key={row.id} className="rounded-xl border border-orange-900/40 bg-black/20 p-4 flex items-start justify-between gap-4"><div><p className="font-medium text-white">{row.name || row.title}</p><p className="text-sm text-orange-300">{row.title}</p><p className="text-sm text-amber-200/70">{row.category} · {row.position}</p><p className="text-xs text-amber-200/60 mt-1">{row.published ? "Published" : "Draft"}</p></div><div className="flex gap-2"><Button type="button" variant="outline" size="sm" onClick={() => edit(row)}><Pencil className="size-4" /> Edit</Button><Button type="button" variant="outline" size="sm" className="border-red-900/50 text-red-300" onClick={() => void remove(row.id)}><Trash2 className="size-4" /> Delete</Button></div></li>)}</ul></div></div>;
}
