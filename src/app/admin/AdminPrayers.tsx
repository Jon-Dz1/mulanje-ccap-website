import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { apiUrl } from "@/lib/apiBase";
import { formatMalawiPhone, malawiPhoneCallHref, malawiWhatsAppNumber } from "../lib/malawiPhone";
import { Button } from "../components/ui/button";

type FollowUpStatus = "NEW" | "PRAYING" | "FOLLOWED_UP" | "CLOSED";
type Filter = "all" | "unread" | "confidential";

type Row = {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  message: string;
  confidential: boolean;
  mayContact: boolean;
  isRead: boolean;
  followUpStatus: FollowUpStatus;
  privateNote: string;
  createdAt: string;
};

type TeamMember = {
  id: string;
  email: string;
  displayName: string;
  isMainAdmin: boolean;
  isPastoralTeam: boolean;
};

const PAGE_SIZE = 10;
const followUpOptions: { value: FollowUpStatus; label: string }[] = [
  { value: "NEW", label: "New" },
  { value: "PRAYING", label: "Being prayed for" },
  { value: "FOLLOWED_UP", label: "Followed up" },
  { value: "CLOSED", label: "Closed" },
];

function formatCreatedAt(value: string) {
  const date = new Date(value);
  const dayAndDate = date
    .toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
    .replace("Sept", "Sep");
  const time = date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
  return `${dayAndDate}, ${time}`;
}

function isFollowUpStatus(value: string): value is FollowUpStatus {
  return followUpOptions.some((option) => option.value === value);
}

export default function AdminPrayers() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [accessLoading, setAccessLoading] = useState(true);
  const [accessError, setAccessError] = useState("");
  const [isPastoralTeam, setIsPastoralTeam] = useState(false);
  const [isMainAdmin, setIsMainAdmin] = useState(false);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [teamError, setTeamError] = useState("");
  const [teamLoading, setTeamLoading] = useState(false);
  const [teamSavingId, setTeamSavingId] = useState<string | null>(null);
  const [teamInviteNotice, setTeamInviteNotice] = useState("");
  const [teamInviteLoading, setTeamInviteLoading] = useState(false);
  const [newMemberName, setNewMemberName] = useState("");
  const [newMemberEmail, setNewMemberEmail] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const requestId = useRef(0);

  useEffect(() => {
    let active = true;
    void fetch(apiUrl("/api/auth/me"), { credentials: "include", cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Could not verify pastoral team access (HTTP ${response.status}).`);
        return response.json() as Promise<{ user: { isMainAdmin: boolean; isPastoralTeam: boolean } }>;
      })
      .then(({ user }) => {
        if (active) {
          setIsMainAdmin(user.isMainAdmin);
          setIsPastoralTeam(user.isPastoralTeam);
        }
      })
      .catch((cause) => {
        if (active) setAccessError(cause instanceof Error ? cause.message : "Could not verify pastoral team access.");
      })
      .finally(() => {
        if (active) setAccessLoading(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!isMainAdmin) return;
    let active = true;
    setTeamLoading(true);
    void fetch(apiUrl("/api/admin/prayers/team"), { credentials: "include", cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Could not load pastoral team (HTTP ${response.status}).`);
        return response.json() as Promise<{ items: TeamMember[] }>;
      })
      .then((data) => {
        if (active) {
          setTeamMembers(data.items);
          setTeamError("");
        }
      })
      .catch((cause) => {
        if (active) setTeamError(cause instanceof Error ? cause.message : "Could not load pastoral team.");
      })
      .finally(() => {
        if (active) setTeamLoading(false);
      });
    return () => { active = false; };
  }, [isMainAdmin]);

  const load = useCallback(async () => {
    if (!isPastoralTeam) {
      setLoading(false);
      return;
    }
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
      const response = await fetch(apiUrl(`/api/admin/prayers?${params}`), {
        credentials: "include",
        cache: "no-store",
      });
      if (!response.ok) throw new Error(`Could not load prayer requests (HTTP ${response.status}).`);
      const data = (await response.json()) as { items: Row[]; total: number };
      if (request === requestId.current) {
        setRows(data.items);
        setTotal(data.total);
      }
    } catch (cause) {
      if (request === requestId.current) {
        setError(cause instanceof Error ? cause.message : "Could not load prayer requests.");
      }
    } finally {
      if (request === requestId.current) setLoading(false);
    }
  }, [filter, isPastoralTeam, page, search]);

  useEffect(() => {
    const timeout = window.setTimeout(() => void load(), search ? 250 : 0);
    return () => window.clearTimeout(timeout);
  }, [load, search]);

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  useEffect(() => {
    if (!loading && page > pageCount) setPage(pageCount);
  }, [loading, page, pageCount]);

  if (accessLoading) {
    return <p className="text-sm text-amber-200/80" role="status">Verifying pastoral team access…</p>;
  }
  if (accessError) return <p className="text-sm text-red-300" role="alert">{accessError}</p>;
  if (!isPastoralTeam) {
    return <p className="text-sm text-red-300" role="alert">Access denied. Prayer requests are restricted to the pastoral team.</p>;
  }

  async function update(id: string, patch: Partial<Pick<Row, "isRead" | "followUpStatus" | "privateNote">>) {
    setError("");
    setNotice("");
    try {
      const response = await fetch(apiUrl(`/api/admin/prayers/${id}`), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(patch),
      });
      if (!response.ok) throw new Error(`Could not update prayer request (HTTP ${response.status}).`);
      window.dispatchEvent(new Event("admin-inbox-updated"));
      setNotice("Prayer request updated.");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update prayer request.");
    }
  }

  async function setTeamPermission(member: TeamMember, isPastoral: boolean) {
    setTeamSavingId(member.id);
    setTeamError("");
    try {
      const response = await fetch(apiUrl(`/api/admin/prayers/team/${member.id}`), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ isPastoralTeam: isPastoral }),
      });
      if (!response.ok) throw new Error(`Could not update ${member.email} (HTTP ${response.status}).`);
      const data = (await response.json()) as { item: TeamMember };
      setTeamMembers((current) => current.map((item) => item.id === member.id ? data.item : item));
    } catch (cause) {
      setTeamError(cause instanceof Error ? cause.message : "Could not update pastoral team access.");
    } finally {
      setTeamSavingId(null);
    }
  }

  async function inviteTeamMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTeamError("");
    setTeamInviteNotice("");
    setTeamInviteLoading(true);
    try {
      const response = await fetch(apiUrl("/api/admin/prayers/team"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ displayName: newMemberName, email: newMemberEmail }),
      });
      const data = await response.json().catch(() => ({})) as { error?: string; item?: TeamMember };
      if (!response.ok) throw new Error(data.error ?? `Could not invite admin (HTTP ${response.status}).`);
      const invitedMember = data.item;
      if (!invitedMember) throw new Error("The invite was sent, but the account details could not be loaded.");
      setTeamMembers((current) => current.some((member) => member.id === invitedMember.id)
        ? current.map((member) => member.id === invitedMember.id ? invitedMember : member)
        : [...current, invitedMember]);
      setTeamInviteNotice(`A setup code was emailed to ${invitedMember.email}. Grant pastoral access by ticking the box after the account appears below.`);
      setNewMemberName("");
      setNewMemberEmail("");
    } catch (cause) {
      setTeamError(cause instanceof Error ? cause.message : "Could not invite admin.");
    } finally {
      setTeamInviteLoading(false);
    }
  }

  async function deleteRequest(row: Row) {
    if (!isMainAdmin || !window.confirm("Delete this request? This cannot be undone.")) return;
    setDeletingId(row.id);
    setError("");
    try {
      const response = await fetch(apiUrl(`/api/admin/prayers/${row.id}`), {
        method: "DELETE",
        credentials: "include",
      });
      if (!response.ok) throw new Error(`Could not delete prayer request (HTTP ${response.status}).`);
      if (expandedId === row.id) setExpandedId(null);
      setNotice("Prayer request deleted.");
      window.dispatchEvent(new Event("admin-inbox-updated"));
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete prayer request.");
    } finally {
      setDeletingId(null);
    }
  }

  function toggleFilter(nextFilter: Filter) {
    setFilter(nextFilter);
    setPage(1);
  }

  function openRequest(row: Row) {
    if (expandedId === row.id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(row.id);
    setNoteDraft(row.privateNote);
    if (!row.isRead) void update(row.id, { isRead: true });
  }

  return (
    <div className="max-w-4xl space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold text-white">Prayer Requests</h1>
        <p className="text-sm text-amber-200/75">Pastoral team only. Requests are automatically deleted after 12 months.</p>
      </header>

      {isMainAdmin ? (
        <details className="rounded-xl border border-orange-900/40 bg-black/25 p-4">
          <summary className="cursor-pointer font-semibold text-white">Pastoral team access</summary>
          <p className="mt-2 text-sm text-amber-200/70">
            Only selected accounts can open prayer requests. The main administrator always has access.
          </p>
          {teamError ? <p className="mt-3 text-sm text-red-300" role="alert">{teamError}</p> : null}
          {teamLoading ? (
            <p className="mt-3 text-sm text-amber-200/70" role="status">Loading admin accounts…</p>
          ) : (
            <ul className="mt-3 divide-y divide-orange-900/30">
              {teamMembers.map((member) => (
                <li key={member.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm font-medium text-white">{member.displayName || member.email}</p>
                    <p className="text-xs text-amber-200/60">{member.email}</p>
                  </div>
                  {member.isMainAdmin ? (
                    <span className="text-xs font-medium text-emerald-300">Main admin · always included</span>
                  ) : (
                    <label className="flex items-center gap-2 text-sm text-amber-100">
                      <input
                        type="checkbox"
                        checked={member.isPastoralTeam}
                        disabled={teamSavingId === member.id}
                        onChange={(event) => void setTeamPermission(member, event.target.checked)}
                      />
                      Pastoral team
                    </label>
                  )}
                </li>
              ))}
            </ul>
          )}
          {teamInviteNotice ? <p className="mt-3 text-sm text-emerald-300" role="status">{teamInviteNotice}</p> : null}
          <form onSubmit={inviteTeamMember} className="mt-5 space-y-3 border-t border-orange-900/30 pt-4">
            <h3 className="text-sm font-semibold text-white">Invite an admin</h3>
            <p className="text-xs text-amber-200/70">
              A setup code is sent by email. The new account does not get prayer access until you select Pastoral team.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs text-amber-100/80">
                <span>Display name</span>
                <input
                  type="text"
                  required
                  maxLength={200}
                  value={newMemberName}
                  onChange={(event) => setNewMemberName(event.target.value)}
                  className="w-full rounded-lg border border-orange-900/50 bg-black/30 px-3 py-2 text-sm text-white focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
                />
              </label>
              <label className="space-y-1 text-xs text-amber-100/80">
                <span>Real email address</span>
                <input
                  type="email"
                  required
                  maxLength={320}
                  value={newMemberEmail}
                  onChange={(event) => setNewMemberEmail(event.target.value)}
                  className="w-full rounded-lg border border-orange-900/50 bg-black/30 px-3 py-2 text-sm text-white focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
                />
              </label>
            </div>
            <Button type="submit" size="sm" disabled={teamInviteLoading} className="bg-orange-600 text-white hover:bg-orange-500">
              {teamInviteLoading ? "Sending setup code…" : "Send account setup code"}
            </Button>
          </form>
        </details>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2" aria-label="Filter prayer requests">
          {([
            ["all", "All"],
            ["unread", "Unread"],
            ["confidential", "Confidential"],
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
              onClick={() => toggleFilter(value)}
            >
              {label}
            </Button>
          ))}
        </div>
        <label className="w-full sm:max-w-xs">
          <span className="sr-only">Search prayer requests</span>
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search requests…"
            className="w-full rounded-lg border border-orange-900/50 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-amber-100/45 focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
          />
        </label>
      </div>

      {error ? <p className="text-sm text-red-300" role="alert">{error}</p> : null}
      {notice ? <p className="text-sm text-emerald-300" role="status">{notice}</p> : null}
      {loading ? <p className="text-sm text-amber-200/80" role="status">Loading prayer requests…</p> : null}

      {!loading && rows.length === 0 ? (
        <p className="text-sm text-amber-200/80">
          {search.trim() ? "No prayer requests match your search." : "No submissions in this view."}
        </p>
      ) : (
        <ul className="space-y-4">
          {rows.map((row) => {
            const isExpanded = expandedId === row.id;
            return (
              <li key={row.id} className="space-y-3 rounded-xl border border-orange-900/40 bg-black/25 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="flex items-center gap-2 font-semibold text-white">
                      {!row.isRead ? (
                        <span className="size-2 shrink-0 rounded-full bg-fuchsia-400 ring-2 ring-fuchsia-400/20" aria-hidden="true" />
                      ) : null}
                      {row.name?.trim() || "Anonymous"}
                      {!row.isRead ? <span className="sr-only">{" "}Unread</span> : null}
                    </p>
                    <p className="text-xs text-amber-200/70">{formatCreatedAt(row.createdAt)}</p>
                  </div>
                  {row.confidential ? (
                    <span className="rounded-full bg-orange-500/20 px-2.5 py-1 text-xs font-semibold text-orange-300 ring-1 ring-orange-500/50">
                      Confidential
                    </span>
                  ) : null}
                </div>

                {row.mayContact || isExpanded ? (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                    {row.email ? (
                      row.mayContact ? (
                        <a className="text-amber-200 underline decoration-amber-200/40 underline-offset-2 hover:text-white" href={`mailto:${row.email}`}>
                          {row.email}
                        </a>
                      ) : (
                        <span className="text-amber-100/80">{row.email}</span>
                      )
                    ) : null}
                    {row.phone ? (
                      row.mayContact && malawiPhoneCallHref(row.phone) ? (
                        <>
                          <a className="text-amber-200 underline decoration-amber-200/40 underline-offset-2 hover:text-white" href={`tel:${malawiPhoneCallHref(row.phone)}`}>
                            Call {formatMalawiPhone(row.phone)}
                          </a>
                          {malawiWhatsAppNumber(row.phone) ? (
                            <a
                              className="text-emerald-300 underline decoration-emerald-300/40 underline-offset-2 hover:text-emerald-200"
                              href={`https://wa.me/${malawiWhatsAppNumber(row.phone)}`}
                              target="_blank"
                              rel="noreferrer"
                            >
                              WhatsApp
                            </a>
                          ) : null}
                        </>
                      ) : row.mayContact ? (
                        <span className="text-red-300">{formatMalawiPhone(row.phone)} · Invalid number</span>
                      ) : (
                        <span className="text-amber-100/80">{formatMalawiPhone(row.phone)}</span>
                      )
                    ) : null}
                  </div>
                ) : null}
                {row.mayContact ? (
                  <p className="text-xs text-amber-200/65">The sender agreed to be contacted.</p>
                ) : (
                  <span className="inline-flex w-fit items-center rounded-full bg-orange-500/20 px-2.5 py-1 text-xs font-semibold text-orange-300 ring-1 ring-orange-500/50">
                    Do not contact
                  </span>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-xs text-amber-100/75">
                    Status
                    <select
                      value={row.followUpStatus}
                      onChange={(event) => {
                        if (isFollowUpStatus(event.target.value)) {
                          void update(row.id, { followUpStatus: event.target.value });
                        }
                      }}
                      className="rounded-md border border-orange-900/50 bg-stone-950 px-2 py-1.5 text-xs text-white focus:border-orange-500 focus:outline-none"
                      aria-label={`Status for ${row.name || "anonymous request"}`}
                    >
                      {followUpOptions.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </select>
                  </label>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="border-orange-800 text-amber-100"
                      aria-expanded={isExpanded}
                      onClick={() => openRequest(row)}
                    >
                      {isExpanded ? "Hide details" : "Open request"}
                    </Button>
                    {isMainAdmin ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="border-red-900/70 text-red-200 hover:bg-red-950/50"
                        disabled={deletingId === row.id}
                        onClick={() => void deleteRequest(row)}
                      >
                        {deletingId === row.id ? "Deleting…" : "Delete"}
                      </Button>
                    ) : null}
                  </div>
                </div>

                {isExpanded ? (
                  <div className="space-y-4 border-t border-orange-900/40 pt-4">
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-white/95">{row.message}</p>
                    <div className="space-y-2">
                      <label htmlFor={`prayer-note-${row.id}`} className="block text-xs font-semibold text-amber-100">
                        Private note <span className="font-normal text-amber-200/60">(only visible to the pastoral team)</span>
                      </label>
                      <textarea
                        id={`prayer-note-${row.id}`}
                        value={noteDraft}
                        onChange={(event) => setNoteDraft(event.target.value)}
                        maxLength={5000}
                        rows={3}
                        placeholder="Add a private pastoral follow-up note…"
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
        <nav className="flex items-center justify-between gap-3 border-t border-orange-900/40 pt-4" aria-label="Prayer request pages">
          <p className="text-xs text-amber-200/70">
            {total} requests · Page {page} of {pageCount}
          </p>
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
