import { useCallback, useEffect, useState } from "react";
import { Mail, MailOpen } from "lucide-react";
import { apiUrl } from "@/lib/apiBase";
import { Button } from "../components/ui/button";

type Contact = { id: string; name: string; email: string; phone?: string | null; subject: string; message: string; teamSlug: string; isRead: boolean; createdAt: string };
export default function AdminContacts() {
  const [rows, setRows] = useState<Contact[]>([]); const [msg, setMsg] = useState<string | null>(null);
  const load = useCallback(async () => { const response = await fetch(apiUrl("/api/admin/contacts"), { credentials: "include" }); if (!response.ok) throw new Error(); setRows(((await response.json()) as { items: Contact[] }).items); }, []);
  useEffect(() => { void load().catch(() => setMsg("Could not load contact messages.")); }, [load]);
  async function toggle(row: Contact) { await fetch(apiUrl(`/api/admin/contacts/${row.id}/read`), { method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ isRead: !row.isRead }) }); await load(); }
  return <div className="max-w-5xl space-y-8"><div><h1 className="text-3xl font-semibold text-white">Contact inbox</h1><p className="text-sm text-amber-200/75 mt-1">Public messages and ministry applications with applicant reply details.</p></div>{msg ? <p className="text-sm text-amber-200/90">{msg}</p> : null}<ul className="space-y-3">{rows.map((row) => <li key={row.id} className={`rounded-lg border px-4 py-4 ${row.isRead ? "border-orange-900/35 bg-black/20" : "border-orange-500/50 bg-orange-950/30"}`}><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-medium text-white">{row.subject}</p>{row.teamSlug ? <p className="mt-1 text-xs font-medium text-amber-100/80">Ministry application · {row.teamSlug}</p> : null}<p className="text-xs text-amber-200/70">{row.name} · <a href={`mailto:${row.email}`} className="hover:underline">{row.email}</a>{row.phone ? ` · ${row.phone}` : ""} · {new Date(row.createdAt).toLocaleString()}</p></div><Button type="button" variant="outline" size="sm" onClick={() => void toggle(row)}>{row.isRead ? <Mail className="size-4" /> : <MailOpen className="size-4" />}{row.isRead ? "Mark unread" : "Mark read"}</Button></div><p className="mt-3 whitespace-pre-wrap text-sm text-amber-100/80">{row.message}</p></li>)}</ul></div>;
}
