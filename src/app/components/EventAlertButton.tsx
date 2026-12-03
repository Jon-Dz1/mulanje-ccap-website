import { useEffect, useState } from "react";
import { BellRing } from "lucide-react";
import { Link } from "react-router";
import { apiUrl } from "@/lib/apiBase";
import { parseEventDate } from "../lib/eventDates";

type PublicEvent = { id: string; date: string };
const SEEN_EVENTS_KEY = "ccap-seen-upcoming-events";

function readSeenEventIds(): Set<string> {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(SEEN_EVENTS_KEY) ?? "[]");
    return Array.isArray(stored) ? new Set(stored.filter((id): id is string => typeof id === "string")) : new Set();
  } catch (error) {
    console.error("Could not read which parish events have been seen.", error);
    return new Set();
  }
}

export default function EventAlertButton() {
  const [upcomingEvents, setUpcomingEvents] = useState<PublicEvent[]>([]);
  const [seenEventIds, setSeenEventIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    let active = true;
    setSeenEventIds(readSeenEventIds());

    const loadUpcomingEvents = () => {
      fetch(apiUrl("/api/public/events"))
        .then((response) => response.ok ? response.json() : Promise.reject(new Error(`Events request failed (${response.status})`)))
        .then((data: { items: PublicEvent[] }) => {
          if (!active) return;
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          const upcoming = data.items.filter((event) => {
            const date = parseEventDate(event.date);
            return date !== null && date >= today;
          });
          setUpcomingEvents(upcoming);
        })
        .catch((error: unknown) => {
          console.error("Could not load published parish events for the event alert.", error);
        });
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === SEEN_EVENTS_KEY) setSeenEventIds(readSeenEventIds());
    };
    window.addEventListener("storage", handleStorage);
    loadUpcomingEvents();
    const interval = window.setInterval(loadUpcomingEvents, 30_000);
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") loadUpcomingEvents();
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      active = false;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const unreadCount = upcomingEvents.filter((event) => !seenEventIds.has(event.id)).length;
  if (upcomingEvents.length === 0) return null;

  function markEventsAsSeen() {
    const seen = new Set(seenEventIds);
    for (const event of upcomingEvents) seen.add(event.id);
    setSeenEventIds(seen);
    try {
      window.localStorage.setItem(SEEN_EVENTS_KEY, JSON.stringify([...seen].slice(-500)));
    } catch (error) {
      console.error("Could not save which parish events have been seen.", error);
    }
  }

  return (
    <Link
      to="/events"
      onClick={markEventsAsSeen}
      aria-label={unreadCount > 0
        ? `${unreadCount} new ${unreadCount === 1 ? "event" : "events"}. View upcoming events`
        : `View ${upcomingEvents.length} upcoming ${upcomingEvents.length === 1 ? "event" : "events"}`}
      title={unreadCount > 0 ? "New events — view calendar" : "View upcoming events"}
      className={`fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] z-40 flex size-12 items-center justify-center rounded-full border text-white shadow-lg transition hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 sm:bottom-[max(1.25rem,env(safe-area-inset-bottom))] sm:right-[max(1.25rem,env(safe-area-inset-right))] ${
        unreadCount > 0
          ? "border-amber-300 bg-amber-400 text-orange-950 shadow-amber-950/25 hover:bg-amber-300 focus-visible:outline-amber-500"
          : "border-orange-300/70 bg-orange-700 shadow-orange-950/25 hover:bg-orange-800 focus-visible:outline-orange-700"
      }`}
    >
      <BellRing className="size-5" aria-hidden />
      {unreadCount > 0 ? (
        <span className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full border-2 border-white bg-orange-700 text-[10px] font-bold leading-none text-white">
          {unreadCount > 9 ? "9+" : unreadCount}
        </span>
      ) : null}
    </Link>
  );
}
