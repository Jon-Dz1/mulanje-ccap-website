import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { Bell, BriefcaseBusiness, Building2, Calendar, FileText, FolderOpen, HeartHandshake, LayoutDashboard, LogOut, Mail, Megaphone, Mic2, Network, Settings, Users, UserRound, DatabaseBackup } from "lucide-react";
import { apiUrl } from "@/lib/apiBase";
import { Button } from "../components/ui/button";

const navCls = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive ? "bg-orange-600 text-white" : "text-amber-100/85 hover:bg-white/10 hover:text-white"
  }`;

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [inboxCounts, setInboxCounts] = useState<{ prayers: number; messages: number } | null>(null);
  const [inboxCountsError, setInboxCountsError] = useState<string | null>(null);
  const [isMainAdmin, setIsMainAdmin] = useState<boolean | null>(null);
  const [isPastoralTeam, setIsPastoralTeam] = useState(false);

  const loadInboxCounts = useCallback(async () => {
    try {
      const response = await fetch(apiUrl("/api/admin/inbox-counts"), {
        credentials: "include",
        cache: "no-store",
      });
      if (!response.ok) throw new Error(`Unread counts request failed (HTTP ${response.status}).`);
      const data = (await response.json()) as { unreadPrayers: number; unreadContacts: number };
      setInboxCounts({ prayers: data.unreadPrayers, messages: data.unreadContacts });
      setInboxCountsError(null);
    } catch (cause) {
      setInboxCountsError(cause instanceof Error ? cause.message : "Could not load unread counts.");
    }
  }, []);

  useEffect(() => {
    void loadInboxCounts();
    const refreshIfVisible = () => {
      if (document.visibilityState === "visible") void loadInboxCounts();
    };
    const interval = window.setInterval(refreshIfVisible, 60_000);
    document.addEventListener("visibilitychange", refreshIfVisible);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refreshIfVisible);
    };
  }, [loadInboxCounts, location.pathname]);

  useEffect(() => {
    const refreshCounts = () => void loadInboxCounts();
    window.addEventListener("admin-inbox-updated", refreshCounts);
    return () => window.removeEventListener("admin-inbox-updated", refreshCounts);
  }, [loadInboxCounts]);

  useEffect(() => {
    let active = true;
    void fetch(apiUrl("/api/auth/me"), { credentials: "include", cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Admin settings request failed (HTTP ${response.status}).`);
        return response.json() as Promise<{ user: { isMainAdmin: boolean; isPastoralTeam: boolean } }>;
      })
      .then((data) => {
        if (active) {
          setIsMainAdmin(data.user.isMainAdmin);
          setIsPastoralTeam(data.user.isPastoralTeam);
        }
      })
      .catch(() => {
        if (active) setIsMainAdmin(null);
      });
    return () => { active = false; };
  }, []);

  async function logout() {
    await fetch(apiUrl("/api/auth/logout"), { method: "POST", credentials: "include" });
    navigate("/admin/login", { replace: true });
  }

  return (
    <div className="flex min-h-screen">
      <aside className="w-56 shrink-0 border-r border-orange-900/40 bg-black/25 p-4 flex flex-col gap-6">
        <div className="flex items-center gap-3">
          <img
            src={`${import.meta.env.BASE_URL}mulanje-mission-hospital-logo.jpg`}
            alt="Church of Central Africa Presbyterian emblem"
            className="size-12 shrink-0 rounded-full object-contain"
            width={48}
            height={48}
          />
          <div className="min-w-0">
            <p className="text-xs tracking-wider text-amber-200/60">Mulanje Mission</p>
            <p className="font-semibold text-white">Admin Panel</p>
          </div>
        </div>
        <nav aria-label="Admin navigation" className="flex flex-col gap-5">
          <NavLink to="/admin" end className={navCls}>
            <LayoutDashboard className="size-4" aria-hidden />
            Dashboard
          </NavLink>
          <section>
            <h2 className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-stone-400">Content</h2>
            <div className="flex flex-col gap-1">
              <NavLink to="/admin/events" className={navCls}><Calendar className="size-4" aria-hidden /> Events</NavLink>
              <NavLink to="/admin/news" className={navCls}><Megaphone className="size-4" aria-hidden /> News</NavLink>
              <NavLink to="/admin/announcements" className={navCls}><Bell className="size-4" aria-hidden /> Top Bar Notice</NavLink>
              <NavLink to="/admin/sermons" className={navCls}><Mic2 className="size-4" aria-hidden /> Sermons</NavLink>
              <NavLink to="/admin/gallery" className={navCls}><FolderOpen className="size-4" aria-hidden /> Gallery</NavLink>
              <NavLink to="/admin/pages" className={navCls}><FileText className="size-4" aria-hidden /> Pages</NavLink>
            </div>
          </section>
          <section>
            <h2 className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-stone-400">People</h2>
            <div className="flex flex-col gap-1">
              <NavLink to="/admin/leadership" className={navCls}><Users className="size-4" aria-hidden /> Leadership</NavLink>
            </div>
          </section>
          <section>
            <h2 className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-stone-400">Church Work</h2>
            <div className="flex flex-col gap-1">
              <NavLink to="/admin/ministries" className={navCls}><Network className="size-4" aria-hidden /> Ministries</NavLink>
              <NavLink to="/admin/programmes" className={navCls}><BriefcaseBusiness className="size-4" aria-hidden /> Programmes</NavLink>
              <NavLink to="/admin/institutions" className={navCls}><Building2 className="size-4" aria-hidden /> Institutions</NavLink>
            </div>
          </section>
          <section>
            <h2 className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-stone-400">Inbox</h2>
            <div className="flex flex-col gap-1">
              {isPastoralTeam ? (
                <NavLink to="/admin/prayers" className={(link) => `${navCls(link)} justify-between`}>
                  <span className="flex items-center gap-2"><HeartHandshake className="size-4" aria-hidden /> Prayer Requests</span>
                  {inboxCounts && inboxCounts.prayers > 0 ? (
                    <span className="min-w-5 rounded-full bg-orange-500 px-1.5 py-0.5 text-center text-[10px] font-semibold text-white">
                      <span aria-hidden="true">{inboxCounts.prayers}</span>
                      <span className="sr-only">{inboxCounts.prayers} unread</span>
                    </span>
                  ) : null}
                </NavLink>
              ) : null}
              <NavLink to="/admin/contacts" className={(link) => `${navCls(link)} justify-between`}>
                <span className="flex items-center gap-2"><Mail className="size-4" aria-hidden /> Messages</span>
                {inboxCounts && inboxCounts.messages > 0 ? (
                  <span className={`min-w-5 rounded-full px-1.5 py-0.5 text-center text-[10px] font-semibold ${inboxCounts.messages ? "bg-orange-500 text-white" : "bg-white/10 text-stone-300"}`}>
                    <span aria-hidden="true">{inboxCounts.messages}</span>
                    <span className="sr-only">{inboxCounts.messages} unread</span>
                  </span>
                ) : null}
              </NavLink>
            </div>
            {inboxCountsError ? <p className="mt-2 px-3 text-xs text-amber-200/70" role="status">Unread counts unavailable.</p> : null}
          </section>
          <section>
            <h2 className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-stone-400">Settings</h2>
            <div className="flex flex-col gap-1">
              <NavLink to="/admin/settings" end className={navCls}>
                <Settings className="size-4" aria-hidden />
                Site Settings
              </NavLink>
              {isMainAdmin === true ? <NavLink to="/admin/settings/backup" className={navCls}>
                <DatabaseBackup className="size-4" aria-hidden />
                Backup
              </NavLink> : null}
              <NavLink to="/admin/settings/account" className={navCls}>
                <UserRound className="size-4" aria-hidden />
                Account
              </NavLink>
            </div>
          </section>
        </nav>
        <div className="mt-auto space-y-2">
          <Button
            type="button"
            variant="outline"
            className="w-full border-white/20 bg-transparent text-stone-100 hover:border-white/35 hover:bg-white/[0.06] hover:text-white"
            onClick={logout}
          >
            <LogOut className="size-4" />
            Log out
          </Button>
          <Link to="/" className="block text-center text-xs text-stone-400 hover:text-white underline-offset-2 hover:underline">
            View public site
          </Link>
        </div>
      </aside>
      <main className="flex-1 p-6 md:p-10">
        <Outlet />
      </main>
    </div>
  );
}
