import { Link, NavLink, Outlet, useNavigate } from "react-router";
import { Bell, BriefcaseBusiness, Building2, Calendar, FileText, FolderOpen, HeartHandshake, LayoutDashboard, LogOut, Mail, Megaphone, Mic2, Network, Settings, Users } from "lucide-react";
import { apiUrl } from "@/lib/apiBase";
import { Button } from "../components/ui/button";

const navCls = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive ? "bg-orange-600 text-white" : "text-amber-100/85 hover:bg-white/10 hover:text-white"
  }`;

export default function AdminLayout() {
  const navigate = useNavigate();

  async function logout() {
    await fetch(apiUrl("/api/auth/logout"), { method: "POST", credentials: "include" });
    navigate("/admin/login", { replace: true });
  }

  return (
    <div className="flex min-h-screen">
      <aside className="w-56 shrink-0 border-r border-orange-900/40 bg-black/25 p-4 flex flex-col gap-6">
        <div>
          <p className="text-xs uppercase tracking-wider text-amber-200/60">Parish</p>
          <p className="font-semibold text-white">Admin</p>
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
              <NavLink to="/admin/announcements" className={navCls}><Bell className="size-4" aria-hidden /> Announcements</NavLink>
              <NavLink to="/admin/sermons" className={navCls}><Mic2 className="size-4" aria-hidden /> Sermon audio</NavLink>
              <NavLink to="/admin/gallery" className={navCls}><FolderOpen className="size-4" aria-hidden /> Gallery</NavLink>
              <NavLink to="/admin/pages" className={navCls}><FileText className="size-4" aria-hidden /> Page content</NavLink>
            </div>
          </section>
          <section>
            <h2 className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-stone-400">People</h2>
            <div className="flex flex-col gap-1">
              <NavLink to="/admin/leadership" className={navCls}><Users className="size-4" aria-hidden /> Leadership</NavLink>
              <NavLink to="/admin/ministries" className={navCls}><Network className="size-4" aria-hidden /> Ministries</NavLink>
              <NavLink to="/admin/programmes" className={navCls}><BriefcaseBusiness className="size-4" aria-hidden /> Programmes</NavLink>
              <NavLink to="/admin/institutions" className={navCls}><Building2 className="size-4" aria-hidden /> Institutions</NavLink>
            </div>
          </section>
          <section>
            <h2 className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-stone-400">Inbox</h2>
            <div className="flex flex-col gap-1">
              <NavLink to="/admin/prayers" className={navCls}><HeartHandshake className="size-4" aria-hidden /> Prayer inbox</NavLink>
              <NavLink to="/admin/contacts" className={navCls}><Mail className="size-4" aria-hidden /> Contact inbox</NavLink>
            </div>
          </section>
          <section>
            <h2 className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-stone-400">Settings</h2>
            <NavLink to="/admin/settings" className={navCls}>
              <Settings className="size-4" aria-hidden />
              Site information
            </NavLink>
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
      <main className="flex-1 overflow-auto p-6 md:p-10">
        <Outlet />
      </main>
    </div>
  );
}
