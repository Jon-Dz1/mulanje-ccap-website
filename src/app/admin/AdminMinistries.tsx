import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { apiUrl } from "@/lib/apiBase";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { getDefaultMinistryRoles, type MinistryRole } from "../data/ministryRoles";
import ImageUploadEditor from "./ImageUploadEditor";

type Ministry = { id: string; slug: string; name: string; icon: string; description: string; details: string; activities: string; teamLeadName: string; teamLeadEmail: string; teamLeadPhone: string; published: boolean; sortOrder: number; rolesCustomized: boolean; roles: MinistryRole[] };
type Form = Omit<Ministry, "id" | "rolesCustomized">;
const empty: Form = { slug: "", name: "", icon: "Users", description: "", details: "", activities: "", teamLeadName: "", teamLeadEmail: "", teamLeadPhone: "", published: true, sortOrder: 0, roles: [] };

export default function AdminMinistries() {
  const [rows, setRows] = useState<Ministry[]>([]);
  const [form, setForm] = useState<Form>(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const load = useCallback(async () => {
    const response = await fetch(apiUrl("/api/admin/ministries"), { credentials: "include" });
    if (!response.ok) throw new Error("load");
    setRows(((await response.json()) as { items: Ministry[] }).items);
  }, []);

  useEffect(() => { void load().catch(() => setMsg("Could not load ministries.")); }, [load]);
  const field = (key: keyof Form) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((value) => ({ ...value, [key]: event.target.value }));
  };

  function edit(row: Ministry) {
    setEditing(row.id);
    setForm({
      ...row,
      roles: row.rolesCustomized ? row.roles.map((role) => ({ ...role })) : getDefaultMinistryRoles(row.slug),
    });
    setMsg(null);
  }

  function reset() {
    setEditing(null);
    setForm({ ...empty });
    setMsg(null);
  }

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
      if (!response.ok || !result.url || result.mediaType !== "image") {
        throw new Error(result.error ?? "The role image could not be uploaded.");
      }
      updateRole(index, "imageUrl", result.url);
      setMsg("Edited role image uploaded. Save the ministry to keep it.");
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Could not reach the server to upload the role image.";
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
    try {
      const response = await fetch(apiUrl(editing ? `/api/admin/ministries/${editing}` : "/api/admin/ministries"), {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ...form,
          sortOrder: Number(form.sortOrder),
          roles: form.roles.map(({ key, name, title, position, bio, imageUrl, published }, index) => ({
            key,
            name,
            title,
            position,
            bio,
            imageUrl,
            published,
            sortOrder: form.roles.length - index,
          })),
        }),
      });
      if (!response.ok) {
        setMsg(((await response.json().catch(() => ({}))) as { error?: string }).error ?? "Save failed.");
        return;
      }
      reset();
      await load();
      setMsg("Saved.");
    } catch {
      setMsg("Could not save ministry.");
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this ministry?")) return;
    setMsg(null);
    try {
      const response = await fetch(apiUrl(`/api/admin/ministries/${id}`), { method: "DELETE", credentials: "include" });
      if (!response.ok) {
        setMsg("Could not delete ministry.");
        return;
      }
      await load();
      if (editing === id) reset();
      setMsg("Ministry deleted.");
    } catch {
      setMsg("Could not delete ministry.");
    }
  }

  return (
    <div className="max-w-5xl space-y-8">
      <div>
        <h1 className="text-3xl font-semibold text-white">Ministries</h1>
        <p className="mt-1 text-sm text-amber-200/75">Manage the ministry cards and detail pages shown publicly.</p>
      </div>

      <form onSubmit={save} className="space-y-6 rounded-xl border border-orange-900/40 bg-black/25 p-6">
        <div>
          <h2 className="text-lg font-medium text-white">{editing ? "Edit ministry" : "Add ministry"}</h2>
          <p className="mt-1 text-sm text-amber-200/70">Ministry details and activities appear on the public ministry page.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label className="text-amber-100/90">Name</Label>
            <Input required value={form.name} onChange={field("name")} className="border-orange-900/50 bg-stone-900/80 text-white" />
          </div>
          <div className="space-y-2">
            <Label className="text-amber-100/90">Slug</Label>
            <Input required pattern="[a-z0-9-]+" value={form.slug} onChange={field("slug")} className="border-orange-900/50 bg-stone-900/80 text-white" />
          </div>
          <div className="space-y-2">
            <Label className="text-amber-100/90">Icon name</Label>
            <Input value={form.icon} onChange={field("icon")} className="border-orange-900/50 bg-stone-900/80 text-white" />
          </div>
          <div className="space-y-2">
            <Label className="text-amber-100/90">Display order</Label>
            <Input type="number" value={form.sortOrder} onChange={field("sortOrder")} className="border-orange-900/50 bg-stone-900/80 text-white" />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label className="text-amber-100/90">Card description</Label>
            <Textarea required value={form.description} onChange={field("description")} rows={2} className="border-orange-900/50 bg-stone-900/80 text-white" />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label className="text-amber-100/90">Detail copy</Label>
            <Textarea required value={form.details} onChange={field("details")} rows={4} className="border-orange-900/50 bg-stone-900/80 text-white" />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label className="text-amber-100/90">Activities, one per line</Label>
            <Textarea value={form.activities} onChange={field("activities")} rows={4} className="border-orange-900/50 bg-stone-900/80 text-white" />
          </div>
          <div className="space-y-2 sm:col-span-2"><h3 className="text-sm font-medium text-amber-100/90">Private team application routing</h3><p className="text-xs text-amber-200/70">Email and phone are hidden from visitors. Applications are delivered to this leader by the configured server mail service.</p></div>
          <div className="space-y-2"><Label className="text-amber-100/90">Responsible team member</Label><Input value={form.teamLeadName} onChange={field("teamLeadName")} className="border-orange-900/50 bg-stone-900/80 text-white" placeholder="Name to be confirmed" /></div>
          <div className="space-y-2"><Label className="text-amber-100/90">Real email address</Label><Input type="email" value={form.teamLeadEmail} onChange={field("teamLeadEmail")} className="border-orange-900/50 bg-stone-900/80 text-white" placeholder="team.leader@example.org" /></div>
          <div className="space-y-2"><Label className="text-amber-100/90">WhatsApp / phone</Label><Input type="tel" value={form.teamLeadPhone} onChange={field("teamLeadPhone")} className="border-orange-900/50 bg-stone-900/80 text-white" placeholder="099X XXX XXX or +265 99 XXX XXXX" /></div>
        </div>
        <section className="space-y-4 border-t border-orange-900/40 pt-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-medium text-white">Ministry roles</h3>
              <p className="mt-1 text-sm text-amber-200/70">These role cards appear on this ministry&apos;s public detail page.</p>
            </div>
            <Button type="button" variant="outline" onClick={addRole}><Plus className="mr-2 size-4" />Add role</Button>
          </div>
          <div className="space-y-4">
            {form.roles.map((role, index) => (
              <div key={role.id ?? `${role.key}-${index}`} className="space-y-4 rounded-lg border border-orange-900/40 bg-stone-900/50 p-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium text-white">Role {index + 1}</h4>
                  <Button type="button" variant="ghost" size="icon" onClick={() => removeRole(index)} aria-label={`Remove role ${index + 1}`}><Trash2 className="size-4" /></Button>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2"><Label className="text-amber-100/90">Role title</Label><Input required value={role.title} onChange={(event) => updateRole(index, "title", event.target.value)} className="border-orange-900/50 bg-stone-900/80 text-white" /></div>
                  <div className="space-y-2"><Label className="text-amber-100/90">Person name</Label><Input value={role.name} onChange={(event) => updateRole(index, "name", event.target.value)} className="border-orange-900/50 bg-stone-900/80 text-white" placeholder="Name to be confirmed" /></div>
                  <div className="space-y-2"><Label className="text-amber-100/90">Position</Label><Input value={role.position} onChange={(event) => updateRole(index, "position", event.target.value)} className="border-orange-900/50 bg-stone-900/80 text-white" /></div>
                  <div className="space-y-2"><Label className="text-amber-100/90">Image URL or upload image</Label><Input value={role.imageUrl} onChange={(event) => updateRole(index, "imageUrl", event.target.value)} className="border-orange-900/50 bg-stone-900/80 text-white" /><ImageUploadEditor accept="image/*" disabled={uploading} ariaLabel={`Upload ministry role ${index + 1} image`} onFileReady={(file) => uploadRoleImage(file, index)} className="border-orange-900/50 bg-stone-900/80 text-white file:text-amber-100" /></div>
                  <div className="space-y-2 sm:col-span-2"><Label className="text-amber-100/90">Responsibilities</Label><Textarea value={role.bio} onChange={(event) => updateRole(index, "bio", event.target.value)} rows={3} className="border-orange-900/50 bg-stone-900/80 text-white" /></div>
                </div>
                <label className="flex items-center gap-2 text-sm text-amber-100/90"><input type="checkbox" checked={role.published} onChange={(event) => updateRole(index, "published", event.target.checked)} /> Published</label>
              </div>
            ))}
            {form.roles.length === 0 ? <p className="rounded-lg border border-dashed border-orange-900/50 p-6 text-sm text-amber-200/70">No ministry roles yet.</p> : null}
          </div>
        </section>
        <label className="flex items-center gap-2 text-sm text-amber-100/90">
          <input type="checkbox" checked={form.published} onChange={(event) => setForm((value) => ({ ...value, published: event.target.checked }))} />
          Published
        </label>
        <div className="flex gap-3">
          <Button type="submit" disabled={uploading}>{editing ? "Update ministry" : <><Plus className="mr-2 size-4" />Create ministry</>}</Button>
          {editing ? <Button type="button" variant="outline" disabled={uploading} onClick={reset}>Cancel</Button> : null}
        </div>
        {msg ? <p role="status" className="text-sm text-amber-200">{msg}</p> : null}
      </form>

      <section className="space-y-3" aria-labelledby="existing-ministries-heading">
        <h2 id="existing-ministries-heading" className="text-lg font-medium text-white">Existing ministries</h2>
        <ul className="space-y-3">
          {rows.map((row) => (
            <li key={row.id} className="flex items-start justify-between gap-4 rounded-lg border border-orange-900/40 bg-black/25 p-4">
              <div>
                <p className="font-medium text-white">{row.name}</p>
                <p className="text-sm text-amber-200/70">{row.slug}</p>
                {row.teamLeadName || row.teamLeadEmail || row.teamLeadPhone ? <p className="mt-1 text-xs text-amber-100/80">Join contact: {row.teamLeadName || "Name not set"}{row.teamLeadEmail ? ` · ${row.teamLeadEmail}` : " · Email not set"}{row.teamLeadPhone ? " · WhatsApp set" : ""}</p> : null}
                <p className="mt-1 text-xs text-amber-200/60">{row.published ? "Published" : "Draft"} · Order {row.sortOrder}</p>
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="outline" size="icon" onClick={() => edit(row)} aria-label={`Edit ${row.name}`}>
                  <Pencil className="size-4" />
                </Button>
                <Button type="button" variant="ghost" size="icon" onClick={() => void remove(row.id)} aria-label={`Delete ${row.name}`}>
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
