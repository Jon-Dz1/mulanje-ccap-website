import { useCallback, useEffect, useState } from "react";
import { apiUrl } from "@/lib/apiBase";
import { Button } from "../components/ui/button";

type Row = {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  message: string;
  confidential: boolean;
  isRead: boolean;
  createdAt: string;
};

export default function AdminPrayers() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch(apiUrl("/api/admin/prayers?limit=50"), { credentials: "include" });
      if (!r.ok) throw new Error("fail");
      const data = (await r.json()) as { items: Row[] };
      setRows(data.items);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function mark(id: string, isRead: boolean) {
    await fetch(apiUrl(`/api/admin/prayers/${id}/read`), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ isRead }),
    });
    await load();
  }

  return (
    <div className="max-w-4xl space-y-6">
      <h1 className="text-3xl font-semibold text-white">Prayer inbox</h1>
      {loading ? (
        <p className="text-amber-200/80 text-sm">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="text-amber-200/80 text-sm">No submissions yet.</p>
      ) : (
        <ul className="space-y-4">
          {rows.map((r) => (
            <li key={r.id} className="rounded-xl border border-orange-900/40 bg-black/25 p-4 space-y-2">
              <div className="flex flex-wrap justify-between gap-2 text-xs text-amber-200/75">
                <span>{new Date(r.createdAt).toLocaleString()}</span>
                {r.confidential ? (
                  <span className="text-amber-400 font-medium">Confidential</span>
                ) : null}
                {r.isRead ? <span className="text-emerald-400/90">Read</span> : <span className="text-orange-300">New</span>}
              </div>
              <p className="text-sm text-white/95 whitespace-pre-wrap">{r.message}</p>
              <p className="text-xs text-amber-200/60">
                {[r.name, r.email, r.phone].filter(Boolean).join(" · ") || "Anonymous"}
              </p>
              <div className="flex gap-2 pt-2">
                {!r.isRead ? (
                  <Button
                    type="button"
                    size="sm"
                    className="bg-orange-600 hover:bg-orange-500 text-white"
                    onClick={() => void mark(r.id, true)}
                  >
                    Mark read
                  </Button>
                ) : (
                  <Button type="button" size="sm" variant="outline" className="border-orange-800 text-amber-100" onClick={() => void mark(r.id, false)}>
                    Mark unread
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
