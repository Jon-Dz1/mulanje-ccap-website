import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { apiUrl } from "@/lib/apiBase";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";

const fields = [
  ["shortName", "Short name"], ["legalName", "Legal name"], ["tagline", "Tagline"], ["city", "City"],
  ["country", "Country"], ["address", "Address (one line per entry)"], ["phoneDisplay", "Phone"], ["email", "Email"],
  ["sundayMorning", "Sunday worship time"], ["midweekStudy", "Midweek study time"],
] as const;

export default function AdminSettings() {
  const [values, setValues] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => { fetch(apiUrl("/api/public/settings")).then((r) => r.json()).then((data: { items: { key: string; value: string }[] }) => setValues(Object.fromEntries(data.items.map((item) => [item.key, item.value])))).catch(() => setMsg("Could not load settings.")); }, []);
  async function save(key: string) { const r = await fetch(apiUrl(`/api/admin/settings/${key}`), { method: "PUT", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ value: values[key] ?? "" }) }); setMsg(r.ok ? "Saved." : "Save failed."); }
  return <div className="max-w-3xl space-y-8"><div><h1 className="text-3xl font-semibold text-white">Site information</h1><p className="text-sm text-amber-200/75 mt-1">Edit the parish details used across public pages.</p></div><div className="space-y-4 rounded-xl border border-orange-900/40 bg-black/25 p-6">{fields.map(([key, label]) => <div key={key} className="space-y-2"><Label className="text-amber-100/90">{label}</Label>{key === "tagline" || key === "address" ? <Textarea value={values[key] ?? ""} onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))} rows={key === "address" ? 3 : 2} className="bg-stone-900/80 border-orange-900/50 text-white" /> : <Input value={values[key] ?? ""} onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))} className="bg-stone-900/80 border-orange-900/50 text-white" />}<Button type="button" size="sm" variant="outline" className="border-orange-800 text-amber-100" onClick={() => void save(key)}><Save className="size-4" /> Save</Button></div>)}{msg ? <p className="text-sm text-amber-200/90">{msg}</p> : null}</div></div>;
}
