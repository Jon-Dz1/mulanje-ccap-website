import { useCallback, useEffect, useRef, useState } from "react";
import { apiUrl } from "@/lib/apiBase";
import { getMinistryApplicationName } from "../lib/contactMessageType";
import { formatMalawiPhone, malawiPhoneCallHref, malawiWhatsAppNumber } from "../lib/malawiPhone";
import { Button } from "../components/ui/button";

type MessageStatus = "NEW" | "REPLIED" | "CLOSED" | "PASSED_TO_MINISTRY";
type Filter = "all" | "unread" | "contact" | "ministry";
type Contact = {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  subject: string;
  message: string;
  teamSlug: string;
  isRead: boolean;
  status: MessageStatus;
  privateNote: string;
  createdAt: string;
};

const PAGE_SIZE = 10;
const statusOptions: { value: MessageStatus; label: string }[] = [
  { value: "NEW", label: "New" },
  { value: "REPLIED", label: "Replied" },
  { value: "CLOSED", label: "Closed" },
  { value: "PASSED_TO_MINISTRY", label: "Passed to ministry" },
];

function formatCreatedAt(value: string) {
  const date = new Date(value);
  const dayAndDate = date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  const time = date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
  return `${dayAndDate}, ${time}`;
}

export default function AdminContacts() {
  const [rows, setRows] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const requestId = useRef(0);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(""), 3000);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const load = useCallback(async () => {
    const request = ++requestId.current;
    setLoading(true);
    setError("");
    const params = new URLSearchParams({
      page: String(page),
      limit: String(PAGE_SIZE),
      filter,
      search: search.trim(),
    });
    try {
      const response = await fetch(apiUrl(`/api/admin/contacts?${params}`), {
        credentials: "include",
        cache: "no-store",
      });
      if (!response.ok) throw new Error(`Could not load messages (HTTP ${response.status}).`);
      const data = await response.json() as { items: Contact[]; total: number };
      if (request === requestId.current) {
        setRows(data.items);
        setTotal(data.total);
      }
    } catch (cause) {
      if (request === requestId.current) {
        setError(cause instanceof Error ? cause.message : "Could not load messages.");
      }
    } finally {
      if (request === requestId.current) setLoading(false);
    }
  }, [filter, page, search]);

  useEffect(() => {
    const timeout = window.setTimeout(() => void load(), search ? 250 : 0);
    return () => window.clearTimeout(timeout);
  }, [load, search]);

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  useEffect(() => {
    if (!loading && page > pageCount) setPage(pageCount);
  }, [loading, page, pageCount]);

  async function update(id: string, patch: Partial<Pick<Contact, "isRead" | "status" | "privateNote">>) {
    setError("");
    setNotice("");
    try {
      const response = await fetch(apiUrl(`/api/admin/contacts/${id}`), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(patch),
      });
      if (!response.ok) throw new Error(`Could not update message (HTTP ${response.status}).`);
      window.dispatchEvent(new Event("admin-inbox-updated"));
      if ("status" in patch || "privateNote" in patch) setNotice("Message updated.");
      else setNotice("");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update message.");
    }
  }

  async function deleteMessage(row: Contact) {
    if (!window.confirm("Delete this message? This cannot be undone.")) return;
    setDeletingId(row.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(apiUrl(`/api/admin/contacts/${row.id}`), {
        method: "DELETE",
        credentials: "include",
      });
      if (!response.ok) throw new Error(`Could not delete message (HTTP ${response.status}).`);
      if (expandedId === row.id) setExpandedId(null);
      window.dispatchEvent(new Event("admin-inbox-updated"));
      setNotice("Message deleted.");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete message.");
    } finally {
      setDeletingId(null);
    }
  }

  function openMessage(row: Contact) {
    if (expandedId === row.id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(row.id);
    setNoteDraft(row.privateNote);
    if (!row.isRead) void update(row.id, { isRead: true });
  }

  function selectFilter(nextFilter: Filter) {
    setFilter(nextFilter);
    setPage(1);
  }

  return (
    <div className="max-w-5xl space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold text-white">Messages</h1>
        <p className="text-sm text-amber-200/75">
          Ministry applications are visible only to the main admin and admins matching the ministry contact email. Messages are deleted after 12 months.
        </p>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2" aria-label="Filter messages">
          {([
            ["all", "All"],
            ["unread", "Unread"],
            ["contact", "Contact messages"],
            ["ministry", "Ministry applications"],
          ] as const).map(([value, label]) => (
            <Button
              key={value}
              type="button"
              size="sm"
              variant={filter === value ? "default" : "outline"}
              className={filter === value
                ? "bg-orange-600 text-white hover:bg-orange-500"
                : "border-orange-900/50 bg-transparent text-amber-100 hover:bg-white/10"}
              aria-pressed={filter === value}
              onClick={() => selectFilter(value)}
            >
              {label}
            </Button>
          ))}
        </div>
        <label className="w-full sm:max-w-xs">
          <span className="sr-only">Search messages</span>
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search messages…"
            className="w-full rounded-lg border border-orange-900/50 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-amber-100/45 focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
          />
        </label>
      </div>

      {error ? <p className="text-sm text-red-300" role="alert">{error}</p> : null}
      {notice ? <p className="admin-notice-fade text-sm text-emerald-300" role="status">{notice}</p> : null}
      {loading ? <p className="text-sm text-amber-200/80" role="status">Loading messages…</p> : null}

      {!loading && rows.length === 0 ? (
        <p className="text-sm text-amber-200/80">
          {total === 0 && filter === "all" && !search.trim()
            ? "No messages yet. Messages from the contact form and ministry applications will appear here."
            : "No messages match your search or filters."}
        </p>
      ) : (
        <ul className="space-y-4">
          {rows.map((row) => {
            const isExpanded = expandedId === row.id;
            const ministry = getMinistryApplicationName(row);
            const callHref = row.phone ? malawiPhoneCallHref(row.phone) : null;
            const whatsappNumber = row.phone ? malawiWhatsAppNumber(row.phone) : null;
            const replyBody = ministry?.toLowerCase() === "mvano"
              ? `Hello ${row.name},\n\nThank you for asking about joining Mvano. Please come to the Mvano meeting on Sunday. We are checking with the Mvano ministry contact to confirm your message arrived.\n\nKind regards,\nMulanje Mission CCAP`
              : ministry
                ? `Hello ${row.name},\n\nThank you for asking about joining ${ministry}. We will share your message with the ministry contact and follow up with meeting details.\n\nKind regards,\nMulanje Mission CCAP`
                : "";
            const options = ministry
              ? statusOptions
              : statusOptions.filter((option) => option.value !== "PASSED_TO_MINISTRY");
            return (
              <li key={row.id} className="space-y-3 rounded-xl border border-orange-900/40 bg-black/25 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-2">
                    <p className="font-semibold text-white">{row.subject}</p>
                    <span className="inline-flex w-fit rounded-full bg-orange-500/15 px-2.5 py-1 text-xs font-medium text-orange-200 ring-1 ring-orange-500/30">
                      {ministry ? `Ministry application · ${ministry}` : "Contact message"}
                    </span>
                    {!row.isRead ? (
                      <p className="flex items-center gap-2 text-xs font-semibold text-fuchsia-200">
                        <span className="size-2 rounded-full bg-fuchsia-400 ring-2 ring-fuchsia-400/20" aria-hidden="true" />
                        New
                        <span className="sr-only"> unread</span>
                      </p>
                    ) : null}
                    <p className="text-sm font-bold text-white">{row.name}</p>
                    <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-amber-200/80">
                      <a
                        className="hover:text-white hover:underline"
                        href={`mailto:${row.email}?subject=${encodeURIComponent(`Re: ${row.subject}`)}${replyBody ? `&body=${encodeURIComponent(replyBody)}` : ""}`}
                      >
                        {row.email}
                      </a>
                      {row.phone ? (
                        <>
                          {callHref ? (
                            <a className="hover:text-white hover:underline" href={`tel:${callHref}`}>Call {formatMalawiPhone(row.phone)}</a>
                          ) : (
                            <span className="text-red-300">{formatMalawiPhone(row.phone)} · Invalid number</span>
                          )}
                          {whatsappNumber ? (
                            <a
                              className="text-emerald-300 hover:text-emerald-200 hover:underline"
                              href={`https://wa.me/${whatsappNumber}`}
                              target="_blank"
                              rel="noreferrer"
                            >
                              WhatsApp
                            </a>
                          ) : null}
                        </>
                      ) : null}
                    </p>
                    <p className="text-xs text-amber-200/60">{formatCreatedAt(row.createdAt)}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    {row.isRead ? (
                      <button
                        type="button"
                        className="text-xs text-amber-200/70 underline underline-offset-2 hover:text-white"
                        onClick={() => void update(row.id, { isRead: false })}
                      >
                        Mark unread
                      </button>
                    ) : null}
                    <label className="flex items-center gap-2 text-xs text-amber-100/75">
                      Status
                      <select
                        value={row.status}
                        onChange={(event) => {
                          const status = options.find((option) => option.value === event.target.value)?.value;
                          if (status) void update(row.id, { status });
                        }}
                        className="rounded-md border border-orange-900/50 bg-stone-950 px-2 py-1.5 text-xs text-white focus:border-orange-500 focus:outline-none"
                        aria-label={`Status for ${row.name}`}
                      >
                        {options.map((option) => (
                          <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                      </select>
                    </label>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="border-orange-800 text-amber-100"
                      aria-expanded={isExpanded}
                      onClick={() => openMessage(row)}
                    >
                      {isExpanded ? "Hide message" : "Open message"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="border-red-900/70 text-red-200 hover:bg-red-950/50"
                      disabled={deletingId === row.id}
                      onClick={() => void deleteMessage(row)}
                    >
                      {deletingId === row.id ? "Deleting…" : "Delete"}
                    </Button>
                  </div>
                </div>

                {isExpanded ? (
                  <div className="space-y-4 border-t border-orange-900/40 pt-4">
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-white/95">{row.message}</p>
                    <div className="space-y-2">
                      <label htmlFor={`message-note-${row.id}`} className="block text-xs font-semibold text-amber-100">
                        Private note <span className="font-normal text-amber-200/60">(only visible to the team)</span>
                      </label>
                      <textarea
                        id={`message-note-${row.id}`}
                        value={noteDraft}
                        onChange={(event) => setNoteDraft(event.target.value)}
                        maxLength={5000}
                        rows={3}
                        placeholder="Add a private follow-up note…"
                        className="w-full rounded-lg border border-orange-900/50 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-amber-100/45 focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
                      />
                      <Button
                        type="button"
                        size="sm"
                        className="bg-orange-600 text-white hover:bg-orange-500"
                        disabled={noteDraft === row.privateNote}
                        onClick={() => void update(row.id, { privateNote: noteDraft })}
                      >
                        Save private note
                      </Button>
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      {total > PAGE_SIZE ? (
        <nav className="flex items-center justify-between gap-3 border-t border-orange-900/40 pt-4" aria-label="Message pages">
          <p className="text-xs text-amber-200/70">{total} messages · Page {page} of {pageCount}</p>
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="border-orange-800 text-amber-100"
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => current - 1)}
            >
              Previous
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="border-orange-800 text-amber-100"
              disabled={page >= pageCount || loading}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </Button>
          </div>
        </nav>
      ) : null}
    </div>
  );
}
