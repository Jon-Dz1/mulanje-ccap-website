import { useCallback, useEffect, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { Link } from "react-router";
import { apiUrl } from "@/lib/apiBase";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { eventDateInputValue } from "../lib/eventDates";

type EventRow = { id: string; title: string; date: string; time: string; location: string; description: string; category: string; published: boolean; sortOrder: number };
type EventForm = Omit<EventRow, "id">;
const emptyForm: EventForm = { title: "", date: "", time: "", location: "", description: "", category: "General", published: true, sortOrder: 0 };

export default function AdminEvents() {
  const [rows, setRows] = useState<EventRow[]>([]);
  const [form, setForm] = useState<EventForm>(emptyForm);
  const [editing, setEditing] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await fetch(apiUrl("/api/admin/events"), { credentials: "include" });
    if (!r.ok) throw new Error("load");
    setRows(((await r.json()) as { items: EventRow[] }).items);
  }, []);
  useEffect(() => { void load().catch(() => setMsg("Could not load events.")); }, [load]);

  function edit(row: EventRow) { setEditing(row.id); setForm({ ...row, date: eventDateInputValue(row.date) }); setMsg(null); }
  function reset() { setEditing(null); setForm(emptyForm); }
  async function save(e: React.FormEvent) {
    e.preventDefault(); setMsg(null);
    try {
      const r = await fetch(apiUrl(editing ? `/api/admin/events/${editing}` : "/api/admin/events"), {
        method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify(form),
      });
      if (!r.ok) { setMsg(((await r.json().catch(() => ({}))) as { error?: string }).error ?? "Save failed."); return; }
      reset(); await load(); setMsg("Saved. Published events now appear on the public calendar.");
    } catch {
      setMsg("Could not reach the server. Please try again.");
    }
  }
  async function remove(id: string) {
    if (!confirm("Delete this event?")) return;
    try {
      const response = await fetch(apiUrl(`/api/admin/events/${id}`), { method: "DELETE", credentials: "include" });
      if (!response.ok) { setMsg(((await response.json().catch(() => ({}))) as { error?: string }).error ?? "Delete failed."); return; }
      await load();
      setMsg("Event deleted.");
    } catch {
      setMsg("Could not reach the server. Please try again.");
    }
  }
  const field = (key: keyof EventForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));

  return <div className="max-w-5xl space-y-8">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="text-3xl font-semibold text-white">Events</h1><p className="text-sm text-amber-200/75 mt-1">Manage events stored in the parish database. Published events appear on the public calendar.</p><p className="mt-2 text-xs text-amber-200/60">{rows.filter((row) => row.published).length} published · {rows.filter((row) => !row.published).length} drafts</p></div>
      <Button asChild type="button" variant="outline"><Link to="/events">View public calendar</Link></Button>
    </div>
    <form onSubmit={save} className="rounded-xl border border-orange-900/40 bg-black/25 p-6 space-y-4">
      <h2 className="text-lg font-medium text-white">{editing ? "Edit event" : "Add event"}</h2>
      <div className="grid sm:grid-cols-2 gap-4">
        {(["title", "date", "time", "location", "category"] as const).map((key) => <div key={key} className="space-y-2"><Label className="text-amber-100/90">{key === "date" ? "Event date" : key[0].toUpperCase() + key.slice(1)}</Label><Input required={key !== "category"} type={key === "date" ? "date" : "text"} value={form[key]} onChange={field(key)} className="bg-stone-900/80 border-orange-900/50 text-white" />{key === "date" ? <p className="text-xs text-amber-200/70">Choose the day this event should appear on the public calendar.</p> : null}</div>)}
        <div className="sm:col-span-2 space-y-2"><Label className="text-amber-100/90">Description</Label><Textarea value={form.description} onChange={field("description")} rows={3} className="bg-stone-900/80 border-orange-900/50 text-white" /></div>
      </div>
      <label className="flex items-center gap-2 text-sm text-amber-100/90"><input type="checkbox" checked={form.published} onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))} /> Published on public site</label>
      {msg ? <p className="text-sm text-amber-200/90">{msg}</p> : null}<div className="flex gap-2"><Button type="submit" className="bg-orange-600 hover:bg-orange-500 text-white">{editing ? "Update event" : "Publish event"}</Button>{editing ? <Button type="button" variant="outline" onClick={reset}>Cancel</Button> : null}</div>
    </form>
    <ul className="space-y-3">{rows.map((row) => <li key={row.id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-orange-900/35 bg-black/20 px-4 py-3"><div><p className="font-medium text-white">{row.title}</p><p className="text-xs text-amber-200/70">{row.date} · {row.time} · {row.location} · {row.published ? "published" : "draft"}</p><p className="text-sm text-amber-100/75 mt-1">{row.description}</p></div><div className="flex gap-2"><Button type="button" variant="outline" size="sm" onClick={() => edit(row)}><Pencil className="size-4" /> Edit</Button><Button type="button" variant="outline" size="sm" className="border-red-900/50 text-red-300" onClick={() => void remove(row.id)}><Trash2 className="size-4" /> Delete</Button></div></li>)}</ul>
  </div>;
}
