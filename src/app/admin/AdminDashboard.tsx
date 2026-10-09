import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, CalendarDays, CheckCircle2, CircleAlert, ClipboardList, Mic2, RefreshCw } from "lucide-react";
import { Link } from "react-router";
import { apiUrl } from "@/lib/apiBase";
import { parseEventDate } from "../lib/eventDates";

type EventSummary = { id: string; title: string; date: string; time: string; location: string; published: boolean };
type SermonSummary = { title: string; preacher: string; createdAt: string } | null;
type PrayerSummary = { id: string; confidential: boolean; isRead: boolean; createdAt: string };
type ActivitySummary = { id: string; actor: string; action: string; subject: string; createdAt: string };
type DashboardSummary = {
  totalPrayers: number;
  unreadPrayers: number;
  recentPrayers: PrayerSummary[];
  unreadContacts: number;
  events: EventSummary[];
  latestSermon: SermonSummary;
  sermonCount: number;
  ministryCount: number;
  institutionCount: number;
  recentActivity: ActivitySummary[];
};

function getUpcomingEvents(events: EventSummary[]) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const upcoming = events
    .map((event) => ({ ...event, parsedDate: parseEventDate(event.date) }))
    .filter((event) => event.parsedDate && event.parsedDate >= today)
    .sort((a, b) => a.parsedDate!.getTime() - b.parsedDate!.getTime());
  const uniqueEvents = new Map<string, (typeof upcoming)[number]>();

  for (const event of upcoming) {
    const date = event.parsedDate!;
    const dateKey = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
    const titleKey = event.title.trim().replace(/\s+/g, " ").toLocaleLowerCase();
    const key = `${dateKey}:${titleKey}`;
    const existing = uniqueEvents.get(key);
    if (!existing || (!existing.published && event.published)) uniqueEvents.set(key, event);
  }

  return [...uniqueEvents.values()];
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

function formatDateTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : formatDate(date);
}

function formatActivityTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? { date: "Date unavailable", time: "" }
    : {
      date: new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(date),
      time: new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(date),
    };
}

export default function AdminDashboard() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(apiUrl("/api/admin/dashboard"), {
        credentials: "include",
        cache: "no-store",
      });
      if (!response.ok) {
        throw new Error(`Dashboard data request failed (HTTP ${response.status}).`);
      }
      setSummary((await response.json()) as DashboardSummary);
    } catch (cause) {
      setError(cause instanceof Error
        ? `${cause.message} Check the database/API connection and try again.`
        : "We couldn’t load the latest dashboard activity. Check the database/API connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const refreshIfVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    const interval = window.setInterval(refreshIfVisible, 60_000);
    document.addEventListener("visibilitychange", refreshIfVisible);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refreshIfVisible);
    };
  }, [load]);

  const upcomingEvents = summary ? getUpcomingEvents(summary.events) : [];
  const featuredEvent = upcomingEvents[0];
  const needsAttention = Boolean(summary && (summary.unreadPrayers > 0 || summary.unreadContacts > 0));

  return (
    <div className="-m-6 min-h-[calc(100vh-3rem)] bg-[linear-gradient(180deg,#0d0c0a_0%,#171310_52%,#451707_100%)] px-6 py-8 text-stone-100 md:-m-10 md:min-h-[calc(100vh-5rem)] md:px-10 md:py-9">
      <div className="mx-auto max-w-6xl space-y-7">
        <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-300/75">Parish administration</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Dashboard</h1>
          <p className="mt-2 text-sm text-stone-300/80">A live overview of messages and activity that may need your attention.</p>
        </div>
          <div className="flex flex-col items-start gap-2 sm:items-end">
            <time className="text-xs text-stone-400">
              {new Intl.DateTimeFormat(undefined, { dateStyle: "full" }).format(new Date())}
            </time>
            <button
              type="button"
              onClick={() => void load()}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-amber-50/80 transition hover:border-amber-300/30 hover:bg-white/[0.08] disabled:cursor-wait disabled:opacity-60"
            >
              <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} aria-hidden />
              Refresh
            </button>
          </div>
        </header>

        {error ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-400/20 bg-red-400/[0.06] px-4 py-3 text-sm text-red-100/90" role="alert">
            <p>{error}</p>
            <button type="button" onClick={() => void load()} className="font-medium underline underline-offset-4 hover:text-white">
              Try again
            </button>
          </div>
        ) : null}

        <section
          aria-label="Parish activity summary"
          className={`flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg px-4 py-4 text-xs ${
            needsAttention ? "bg-amber-300/10 text-amber-200" : "bg-emerald-300/[0.08] text-emerald-200"
          }`}
        >
          {needsAttention
            ? <CircleAlert className="size-4 shrink-0" aria-hidden />
            : <CheckCircle2 className="size-4 shrink-0" aria-hidden />}
          <span className="font-semibold">{loading ? "Checking parish activity…" : needsAttention ? "Needs your attention" : "All caught up"}</span>
          <span className="hidden h-4 w-px bg-current/20 sm:block" aria-hidden />
          <Link to="/admin/prayers" className="transition hover:underline">
            {loading ? "—" : summary?.unreadPrayers ?? "—"} unread prayer requests
          </Link>
          <span aria-hidden>·</span>
          <Link to="/admin/contacts" className="transition hover:underline">
            {loading ? "—" : summary?.unreadContacts ?? "—"} contact messages
          </Link>
        </section>

        <section className="grid gap-5 xl:grid-cols-[1.6fr_0.9fr]">
          <section className="rounded-2xl border border-white/[0.08] bg-white/[0.035] p-5 sm:p-7" aria-labelledby="upcoming-events-heading">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-300/70">Parish calendar</p>
              {featuredEvent?.parsedDate ? (
                <span className="text-xs font-medium text-amber-300">
                  {Math.max(0, Math.ceil((featuredEvent.parsedDate.getTime() - new Date().setHours(0, 0, 0, 0)) / 86_400_000))} days away
                </span>
              ) : null}
            </div>
            <h2 id="upcoming-events-heading" className="sr-only">Upcoming events</h2>
            {loading ? (
              <p className="mt-6 text-sm text-stone-400">Loading upcoming events…</p>
            ) : featuredEvent ? (
              <>
                <div className="mt-5 flex items-start gap-4 sm:gap-6">
                  {featuredEvent.parsedDate ? (
                    <div className="flex w-[86px] shrink-0 flex-col items-center justify-center rounded-lg bg-amber-300/10 px-2 py-3 text-amber-300">
                      <span className="text-[10px] font-semibold uppercase">{new Intl.DateTimeFormat(undefined, { month: "short" }).format(featuredEvent.parsedDate)}</span>
                      <span className="mt-0.5 text-3xl font-semibold leading-none text-white">{featuredEvent.parsedDate.getDate()}</span>
                      <span className="mt-2 text-[10px] uppercase">{new Intl.DateTimeFormat(undefined, { weekday: "long" }).format(featuredEvent.parsedDate)}</span>
                    </div>
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-semibold leading-snug text-white sm:text-2xl">{featuredEvent.title}</h3>
                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-stone-400">
                      <time className="inline-flex items-center gap-1.5">
                        <CalendarDays className="size-3.5" aria-hidden />
                        {featuredEvent.parsedDate ? formatDate(featuredEvent.parsedDate) : featuredEvent.date}
                      </time>
                      <span className={`rounded-full px-2.5 py-1 text-[10px] font-medium ${
                        featuredEvent.published ? "bg-emerald-400/10 text-emerald-200" : "bg-white/[0.07] text-stone-300"
                      }`}>
                        {featuredEvent.published ? "Published" : "Draft"}
                      </span>
                    </div>
                    {[featuredEvent.time, featuredEvent.location]
                      .filter((detail) => detail.trim() && !/^to be confirmed$/i.test(detail.trim())).length ? (
                        <p className="mt-2 text-xs text-stone-400">
                          {[featuredEvent.time, featuredEvent.location]
                            .filter((detail) => detail.trim() && !/^to be confirmed$/i.test(detail.trim())).join(" · ")}
                        </p>
                      ) : null}
                  </div>
                </div>
                {upcomingEvents.length > 1 ? (
                  <ul className="mt-5 divide-y divide-white/[0.07] border-t border-white/[0.07]">
                    {upcomingEvents.slice(1, 4).map((event) => (
                      <li key={event.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                        <p className="min-w-0 truncate text-sm font-medium text-stone-200">{event.title}</p>
                        <time className="shrink-0 text-xs text-stone-400">
                          {event.parsedDate ? formatDate(event.parsedDate) : event.date}
                        </time>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
                  <span className="text-xs text-stone-400">Next published event</span>
                  <Link to="/admin/events" className="inline-flex items-center gap-2 rounded-lg bg-[#251c15] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#382419]">
                    Manage events <ArrowUpRight className="size-3.5" aria-hidden />
                  </Link>
                </div>
              </>
            ) : (
              <div className="mt-6">
                <p className="text-sm text-stone-400">
                  {error ? "Event details are unavailable until the dashboard refreshes." : "There are no upcoming published events."}
                </p>
                <Link to="/admin/events" className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-amber-200 hover:underline">
                  Manage events <ArrowUpRight className="size-3.5" aria-hidden />
                </Link>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-white/[0.08] bg-white/[0.035] p-5 sm:p-6" aria-labelledby="parish-at-a-glance-heading">
            <h2 id="parish-at-a-glance-heading" className="text-lg font-semibold text-white">Parish at a glance</h2>
            <p className="text-xs text-stone-400">Published content &amp; community</p>
            <div className="mt-3 divide-y divide-white/[0.07]">
              {[
                { title: "Sermons in library", detail: "Published messages available online", value: summary?.sermonCount, href: "/admin/sermons" },
                { title: "Ministries", detail: "Serving and supporting the congregation", value: summary?.ministryCount, href: "/admin/ministries" },
                { title: "Institutions", detail: "Church schools, health and community work", value: summary?.institutionCount, href: "/admin/institutions" },
              ].map(({ title, detail, value, href }) => (
                <Link key={title} to={href} className="group flex items-center gap-4 py-3.5 first:pt-1 last:pb-1">
                  <span className="w-8 shrink-0 text-2xl font-medium leading-none text-white">{loading ? "—" : value ?? "—"}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-stone-200">{title}</span>
                    <span className="mt-1 block text-xs leading-4 text-stone-400">{detail}</span>
                  </span>
                  <ArrowUpRight className="size-3.5 shrink-0 text-white/25 transition group-hover:text-amber-200" aria-hidden />
                </Link>
              ))}
            </div>
          </section>
        </section>

        <section className="grid gap-5 xl:grid-cols-[1.6fr_0.9fr]">
          <section className="rounded-2xl border border-white/[0.08] bg-white/[0.035] p-5 sm:p-6" aria-labelledby="recent-admin-activity-heading">
            <div className="flex items-center justify-between gap-3">
              <h2 id="recent-admin-activity-heading" className="text-lg font-semibold text-white">Recent admin activity</h2>
              <ClipboardList className="size-4 shrink-0 text-stone-400" aria-hidden />
            </div>
            {loading ? (
              <p className="mt-4 text-sm text-stone-400">Loading recent activity…</p>
            ) : summary?.recentActivity.length ? (
              <ul className="mt-3 divide-y divide-white/[0.07]">
                {summary.recentActivity.map((activity) => {
                  const activityTime = formatActivityTime(activity.createdAt);
                  return (
                    <li key={activity.id} className="flex items-center gap-3 py-4 first:pt-2 last:pb-0">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-stone-300">
                      <ClipboardList className="size-4" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm leading-5 text-stone-200">
                        <span className="font-semibold capitalize text-white">{activity.action}</span>{" "}
                        <span className="font-medium text-stone-100">{activity.subject}</span>
                      </p>
                      <span className="mt-1 block text-xs text-stone-400">by {activity.actor}</span>
                    </div>
                    <time className="shrink-0 text-right text-xs text-stone-300" dateTime={activity.createdAt}>
                      {activityTime.date}
                      {activityTime.time ? <span className="mt-1 block text-stone-500">{activityTime.time}</span> : null}
                    </time>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-stone-400">
                {error ? "Recent admin activity is unavailable." : "No content changes have been recorded yet."}
              </p>
            )}
          </section>

          <div className="space-y-5">
            <Link to="/admin/sermons" className="group block rounded-2xl border border-white/[0.08] bg-amber-300/[0.06] p-5 transition hover:border-amber-300/20 hover:bg-amber-300/[0.09] sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 text-amber-300/75">
                  <Mic2 className="size-4" aria-hidden />
                  <span className="text-[11px] font-semibold uppercase tracking-[0.08em]">Latest sermon</span>
                </div>
                <ArrowUpRight className="size-4 text-white/30 transition group-hover:text-amber-200" aria-hidden />
              </div>
              {loading ? (
                <p className="mt-4 text-sm text-stone-400">Checking recent uploads…</p>
              ) : summary?.latestSermon ? (
                <>
                  <h2 className="mt-3 text-lg font-semibold leading-snug text-white">{summary.latestSermon.title}</h2>
                  <p className="mt-2 text-xs text-stone-400">
                    {summary.latestSermon.preacher} · Uploaded {formatDateTime(summary.latestSermon.createdAt)}
                  </p>
                </>
              ) : (
                <p className="mt-4 text-sm text-stone-400">
                  {error ? "Recent upload details are unavailable." : "No sermons have been uploaded yet."}
                </p>
              )}
            </Link>

            <section className="rounded-2xl border border-white/[0.08] bg-white/[0.035] p-5 sm:p-6" aria-labelledby="prayer-requests-heading">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-300/70">Pastoral care</p>
                  <h2 id="prayer-requests-heading" className="sr-only">Recent prayer requests</h2>
                </div>
                <span className="text-xs text-stone-400">
                  {loading ? "—" : summary?.totalPrayers ?? "—"} received total
                </span>
              </div>
              {loading ? (
                <p className="mt-4 text-sm text-stone-400">Loading prayer requests…</p>
              ) : summary?.recentPrayers.length ? (
                <ul className="mt-3 divide-y divide-white/[0.07]">
                  {summary.recentPrayers.map((prayer) => (
                    <li key={prayer.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-0">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-stone-200">
                          {prayer.confidential ? "Confidential request" : "Prayer request"}
                        </p>
                        <time className="mt-1 block text-xs text-stone-400" dateTime={prayer.createdAt}>
                          Received {formatDateTime(prayer.createdAt)}
                        </time>
                      </div>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        prayer.isRead ? "bg-white/[0.06] text-stone-300" : "bg-amber-300/10 text-amber-200"
                      }`}>
                        {prayer.isRead ? "Reviewed" : "Needs review"}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-sm text-stone-400">
                  {error ? "Prayer request details are unavailable." : "No prayer requests have been received yet."}
                </p>
              )}
            </section>
          </div>
        </section>
      </div>
    </div>
  );
}
