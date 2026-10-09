import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { apiUrl } from "@/lib/apiBase";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";

type Page = { slug: "home" | "about" | "give" | "contact"; title: string; content: string; published: boolean };
const slugs: Page["slug"][] = ["home", "about", "give", "contact"];
export default function AdminPages() {
  const [pages, setPages] = useState<Record<string, Page>>({}); const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => { fetch(apiUrl("/api/admin/pages"), { credentials: "include" }).then((response) => response.json()).then((data: { items: Page[] }) => setPages(Object.fromEntries(data.items.map((page) => [page.slug, page])))).catch(() => setMsg("Could not load page content.")); }, []);
  async function save(slug: Page["slug"]) { const page = pages[slug]; if (!page) return; const response = await fetch(apiUrl(`/api/admin/pages/${slug}`), { method: "PUT", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify(page) }); setMsg(response.ok ? `${slug} page saved.` : "Save failed."); }
  function update(slug: string, patch: Partial<Page>) { setPages((current) => ({ ...current, [slug]: { ...(current[slug] ?? { slug, title: "", content: "", published: true }), ...patch } as Page })); }
  return <div className="max-w-4xl space-y-8"><div><h1 className="text-3xl font-semibold text-white">Page content</h1><p className="text-sm text-amber-200/75 mt-1">Edit the shared content blocks shown on the Home, About, Give, and Contact pages.</p></div>{slugs.map((slug) => { const page = pages[slug] ?? { slug, title: slug[0].toUpperCase() + slug.slice(1), content: "", published: true }; return <section key={slug} className="rounded-xl border border-orange-900/40 bg-black/25 p-6 space-y-4"><div className="flex items-center justify-between gap-3"><h2 className="text-lg font-medium text-white">{page.title}</h2><label className="flex items-center gap-2 text-sm text-amber-100/90"><input type="checkbox" checked={page.published} onChange={(event) => update(slug, { published: event.target.checked })} /> Published</label></div><div className="space-y-2"><Label className="text-amber-100/90">Page title</Label><Input value={page.title} onChange={(event) => update(slug, { title: event.target.value })} className="bg-stone-900/80 border-orange-900/50 text-white" /></div><div className="space-y-2"><Label className="text-amber-100/90">Content</Label><Textarea value={page.content} onChange={(event) => update(slug, { content: event.target.value })} rows={8} className="bg-stone-900/80 border-orange-900/50 text-white" /></div><Button type="button" variant="outline" className="border-orange-800 text-amber-100" onClick={() => void save(slug)}><Save className="size-4" /> Save page</Button></section>})}{msg ? <p className="text-sm text-amber-200/90">{msg}</p> : null}</div>;
}
