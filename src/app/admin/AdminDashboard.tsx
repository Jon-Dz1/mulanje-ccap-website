import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { apiUrl } from "@/lib/apiBase";
import { parseEventDate } from "../lib/eventDates";

type EventSummary = { id: string; title: string; date: string; time: string; location: string; published: boolean };
type ActivitySummary = { id: string; actor: string; action: string; subject: string; createdAt: string };
type DashboardSummary = {
  events: EventSummary[];
  sermonCount: number;
  ministryCount: number;
  programmeCount: number;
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

function formatActivityTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? { date: "Date unavailable", time: "" }
    : {
      date: new Intl.DateTimeFormat(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(date),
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

  return (
    <div className="-m-6 min-h-screen px-6 py-8 text-stone-100 md:-m-10 md:min-h-screen md:px-10 md:py-9">
      <div className="mx-auto max-w-6xl space-y-7">
        <header className="flex flex-wrap items-baseline justify-between gap-4">
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Dashboard</h1>
          <time className="text-xs text-stone-400">
            {new Intl.DateTimeFormat(undefined, { dateStyle: "full" }).format(new Date())}
          </time>
        </header>

        {error ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-400/20 bg-red-400/[0.06] px-4 py-3 text-sm text-red-100/90" role="alert">
            <p>{error}</p>
            <button type="button" onClick={() => void load()} className="font-medium underline underline-offset-4 hover:text-white">
              Try again
            </button>
          </div>
        ) : null}

        <section aria-label="Overview statistics">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
            {[
              { title: "Sermons", value: summary?.sermonCount, href: "/admin/sermons" },
              { title: "Ministries", value: summary?.ministryCount, href: "/admin/ministries" },
              { title: "Programmes", value: summary?.programmeCount, href: "/admin/programmes" },
              { title: "Institutions", value: summary?.institutionCount, href: "/admin/institutions" },
              { title: "Upcoming events", value: upcomingEvents.length, href: "/admin/events" },
            ].map(({ title, value, href }) => (
              <Link
                key={title}
                to={href}
                className="flex min-h-24 flex-col justify-center gap-2 rounded-xl border border-white/[0.08] bg-black/20 px-4 py-3 transition duration-200 hover:-translate-y-0.5 hover:border-orange-400/50 hover:bg-white/[0.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300"
              >
                <span className="text-2xl font-semibold leading-none text-white">{loading ? "—" : value ?? "—"}</span>
                <span className="text-sm font-medium text-stone-300">{title}</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-white/[0.08] bg-white/[0.035] p-5 sm:p-6" aria-labelledby="recent-admin-activity-heading">
          <h2 id="recent-admin-activity-heading" className="text-lg font-semibold text-white">Recent activity</h2>
          {loading ? (
            <p className="mt-4 text-sm text-stone-400">Loading recent activity…</p>
          ) : summary?.recentActivity.length ? (
            <ul className="mt-3 divide-y divide-white/[0.07]">
              {summary.recentActivity.map((activity) => {
                const activityTime = formatActivityTime(activity.createdAt);
                return (
                  <li key={activity.id} className="flex items-center justify-between gap-3 py-4 first:pt-2 last:pb-0">
                    <p className="min-w-0 text-sm leading-5 text-stone-200">
                      <span className="font-semibold capitalize text-white">{activity.action}</span>{" "}
                      <span className="font-medium text-stone-100">{activity.subject}</span>{" "}
                      <span className="text-stone-400">by {activity.actor}</span>
                    </p>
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
              {error ? "Recent activity is unavailable." : "No content changes have been recorded yet."}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
