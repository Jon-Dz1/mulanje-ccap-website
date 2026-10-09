import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { CalendarDays, CalendarPlus, ChevronLeft, ChevronRight, Clock, MapPin } from "lucide-react";
import { apiUrl } from "@/lib/apiBase";
import PageHeader from "../components/PageHeader";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";
import { eventDateKey, formatEventDate, parseEventDate } from "../lib/eventDates";

type ChurchEvent = {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  description: string;
  category: string;
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const EVENT_COLORS = [
  "bg-orange-600",
  "bg-emerald-600",
  "bg-sky-700",
  "bg-fuchsia-700",
  "bg-amber-600",
  "bg-indigo-600",
];

function categoryColor(category: string) {
  const hash = [...category].reduce((total, char) => total + char.charCodeAt(0), 0);
  return EVENT_COLORS[hash % EVENT_COLORS.length];
}

export default function Events() {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const [events, setEvents] = useState<ChurchEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(today);
  const [registrationEvent, setRegistrationEvent] = useState<ChurchEvent | null>(null);
  const [registrationMessage, setRegistrationMessage] = useState<string | null>(null);
  const [registrationPending, setRegistrationPending] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(apiUrl("/api/public/events"))
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("Could not load events.")))
      .then((data: { items: ChurchEvent[] }) => {
        if (!active) return;
        setEvents(data.items);
        const datedEvents = data.items
          .map((event) => ({ event, date: parseEventDate(event.date) }))
          .filter((entry): entry is { event: ChurchEvent; date: Date } => entry.date !== null)
          .sort((left, right) => left.date.getTime() - right.date.getTime());
        const initialEvent = datedEvents.find((entry) => entry.date >= today) ?? datedEvents.at(-1);
        if (initialEvent) {
          setMonth(new Date(initialEvent.date.getFullYear(), initialEvent.date.getMonth(), 1));
          setSelectedDate(initialEvent.date);
        }
      })
      .catch(() => {
        if (active) setLoadError("Events could not be loaded. Please try again later.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const eventsByDate = useMemo(() => {
    const grouped = new Map<string, ChurchEvent[]>();
    for (const event of events) {
      const date = parseEventDate(event.date);
      if (!date) continue;
      const key = eventDateKey(date);
      grouped.set(key, [...(grouped.get(key) ?? []), event]);
    }
    return grouped;
  }, [events]);
  const unplacedEvents = events.filter((event) => !parseEventDate(event.date));

  const calendarDays = useMemo(() => {
    const firstDay = new Date(month.getFullYear(), month.getMonth(), 1);
    const gridStart = new Date(firstDay);
    gridStart.setDate(firstDay.getDate() - firstDay.getDay());
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(gridStart);
      date.setDate(gridStart.getDate() + index);
      return date;
    });
  }, [month]);
  const selectedEvents = eventsByDate.get(eventDateKey(selectedDate)) ?? [];
  const datedEvents = events
    .map((event) => ({ event, date: parseEventDate(event.date) }))
    .filter((entry): entry is { event: ChurchEvent; date: Date } => entry.date !== null)
    .sort((left, right) => left.date.getTime() - right.date.getTime());
  const featuredEvent = datedEvents.find((entry) => entry.date >= today)?.event ?? datedEvents.at(-1)?.event ?? events[0] ?? null;
  const orderedEvents = [...events].sort((left, right) => {
    const leftDate = parseEventDate(left.date)?.getTime() ?? Number.MAX_SAFE_INTEGER;
    const rightDate = parseEventDate(right.date)?.getTime() ?? Number.MAX_SAFE_INTEGER;
    const leftUpcoming = leftDate >= today.getTime();
    const rightUpcoming = rightDate >= today.getTime();
    if (leftUpcoming !== rightUpcoming) return leftUpcoming ? -1 : 1;
    return leftUpcoming ? leftDate - rightDate : rightDate - leftDate;
  });

  async function registerForEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!registrationEvent) return;
    const form = event.currentTarget;
    setRegistrationPending(true);
    setRegistrationMessage(null);
    try {
      const response = await fetch(apiUrl(`/api/public/events/${registrationEvent.id}/register`), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form).entries())),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Registration could not be submitted.");
      setRegistrationMessage("Thank you. Your registration has been received.");
      form.reset();
    } catch (error) {
      setRegistrationMessage(error instanceof Error ? error.message : "Registration could not be submitted. Please try again.");
    } finally {
      setRegistrationPending(false);
    }
  }

  function changeMonth(amount: number) {
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1));
  }

  return (
    <div>
      <PageHeader
        title="Upcoming events"
        subtitle="Join us for worship, fellowship, and service"
        imageUrl={PAGE_HEADER_IMAGES.events}
      />

      {loadError ? <p role="alert" className="bg-red-50 px-4 py-3 text-center text-sm text-red-800">{loadError}</p> : null}

      {featuredEvent ? (
        <section className="bg-white py-10">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="rounded-lg bg-gradient-to-br from-orange-600 to-amber-900 p-8 text-white md:p-10">
              <p className="mb-3 inline-flex rounded-full bg-white px-3 py-1 text-sm text-orange-700">Featured event</p>
              <h2 className="mb-4 text-3xl font-semibold md:text-4xl">{featuredEvent.title}</h2>
              <div className="mb-5 grid gap-3 md:grid-cols-3">
                <p className="flex items-center gap-2"><CalendarDays size={18} aria-hidden />{formatEventDate(featuredEvent.date)}</p>
                <p className="flex items-center gap-2"><Clock size={18} aria-hidden />{featuredEvent.time}</p>
                <p className="flex items-center gap-2"><MapPin size={18} aria-hidden />{featuredEvent.location}</p>
              </div>
              {featuredEvent.description ? <p className="mb-5 text-amber-100">{featuredEvent.description}</p> : null}
              <button
                type="button"
                onClick={() => { setRegistrationEvent(registrationEvent?.id === featuredEvent.id ? null : featuredEvent); setRegistrationMessage(null); }}
                className="rounded-lg bg-white px-5 py-2.5 font-medium text-orange-700 hover:bg-orange-50"
              >
                {registrationEvent?.id === featuredEvent.id ? "Close registration" : "Register"}
              </button>
              {registrationEvent?.id === featuredEvent.id ? (
                <form onSubmit={registerForEvent} className="mt-5 grid gap-3 rounded-lg bg-white/10 p-4 md:grid-cols-3">
                  <label className="text-sm"><span className="mb-1 block text-amber-100">Name</span><input name="name" required maxLength={200} className="w-full rounded-md border-0 px-3 py-2 text-slate-900" /></label>
                  <label className="text-sm"><span className="mb-1 block text-amber-100">Email</span><input name="email" type="email" required maxLength={320} className="w-full rounded-md border-0 px-3 py-2 text-slate-900" /></label>
                  <label className="text-sm"><span className="mb-1 block text-amber-100">Phone (optional)</span><input name="phone" maxLength={40} className="w-full rounded-md border-0 px-3 py-2 text-slate-900" /></label>
                  <div className="flex flex-wrap items-center gap-3 md:col-span-3">
                    <button type="submit" disabled={registrationPending} className="rounded-lg bg-amber-100 px-5 py-2 font-medium text-orange-800 hover:bg-white disabled:opacity-60">{registrationPending ? "Submitting..." : "Submit registration"}</button>
                    {registrationMessage ? <p role="status" className="text-sm text-amber-100">{registrationMessage}</p> : null}
                  </div>
                </form>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      <section className="bg-orange-50 py-12 md:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 text-center">
            <p className="mb-2 text-sm font-medium uppercase tracking-wide text-orange-700">Church calendar</p>
            <h2 className="text-3xl font-semibold text-slate-900">Events calendar</h2>
            <p className="mt-2 text-slate-600">Events published by the parish office appear here automatically.</p>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-200 px-3 py-3 sm:px-5">
              <button type="button" onClick={() => changeMonth(-1)} aria-label="Previous month" className="rounded-md p-2 text-slate-700 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600">
                <ChevronLeft className="size-5" aria-hidden />
              </button>
              <div className="flex items-center gap-3">
                <h3 className="text-lg font-semibold text-slate-900 sm:text-xl" aria-live="polite">
                  {new Intl.DateTimeFormat("en", { month: "long", year: "numeric" }).format(month)}
                </h3>
                <button type="button" onClick={() => { setMonth(new Date(today.getFullYear(), today.getMonth(), 1)); setSelectedDate(today); }} className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50">
                  Today
                </button>
              </div>
              <button type="button" onClick={() => changeMonth(1)} aria-label="Next month" className="rounded-md p-2 text-slate-700 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600">
                <ChevronRight className="size-5" aria-hidden />
              </button>
            </div>

            <div className="overflow-x-auto">
              <div className="min-w-[660px]">
                <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
                  {WEEKDAYS.map((weekday) => <div key={weekday} className="px-2 py-2 text-center text-xs font-semibold uppercase tracking-wide text-slate-600">{weekday}</div>)}
                </div>
                <div className="grid grid-cols-7">
                  {calendarDays.map((date) => {
                    const key = eventDateKey(date);
                    const dayEvents = eventsByDate.get(key) ?? [];
                    const isCurrentMonth = date.getMonth() === month.getMonth();
                    const isToday = key === eventDateKey(today);
                    const isSelected = key === eventDateKey(selectedDate);
                    return (
                      <div key={key} className={`min-h-[112px] border-b border-r border-slate-200 p-1.5 sm:p-2 ${isCurrentMonth ? "bg-white" : "bg-slate-50/70"} ${isSelected ? "ring-2 ring-inset ring-orange-500" : ""}`}>
                        <button
                          type="button"
                          onClick={() => setSelectedDate(date)}
                          aria-label={new Intl.DateTimeFormat("en", { dateStyle: "full" }).format(date)}
                          aria-pressed={isSelected}
                          className={`mb-1 flex size-7 items-center justify-center rounded-full text-xs ${isToday ? "bg-orange-600 font-bold text-white" : isCurrentMonth ? "text-slate-800 hover:bg-slate-100" : "text-slate-400 hover:bg-slate-100"}`}
                        >
                          {date.getDate()}
                        </button>
                        <div className="space-y-1">
                          {dayEvents.slice(0, 3).map((event) => (
                            <button
                              key={event.id}
                              type="button"
                              onClick={() => setSelectedDate(date)}
                              title={`${event.title}${event.time ? ` · ${event.time}` : ""}`}
                              className={`block w-full truncate rounded-sm px-1.5 py-1 text-left text-[11px] leading-tight text-white hover:brightness-110 ${categoryColor(event.category)}`}
                            >
                              {event.title}
                            </button>
                          ))}
                          {dayEvents.length > 3 ? <p className="px-1 text-[11px] font-medium text-slate-600">+{dayEvents.length - 3} more</p> : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="border-t border-slate-200 bg-white p-4 sm:p-6">
              <h3 className="mb-4 text-lg font-semibold text-slate-900">
                {new Intl.DateTimeFormat("en", { dateStyle: "full" }).format(selectedDate)}
              </h3>
              {loading ? <p className="text-sm text-slate-600">Loading events...</p> : null}
              {!loading && !loadError && selectedEvents.length === 0 ? <p className="text-sm text-slate-600">No events scheduled for this day.</p> : null}
              <div className="grid gap-3 md:grid-cols-2">
                {selectedEvents.map((event) => (
                  <article key={event.id} className="rounded-lg border border-slate-200 p-4">
                    <div className="flex items-start gap-3">
                      <span className={`mt-1.5 size-3 shrink-0 rounded-sm ${categoryColor(event.category)}`} aria-hidden />
                      <div className="min-w-0">
                        <h4 className="font-semibold text-slate-900">{event.title}</h4>
                        {event.category ? <p className="mt-1 text-xs font-medium text-orange-700">{event.category}</p> : null}
                        <p className="mt-2 flex items-center gap-2 text-sm text-slate-600"><Clock className="size-4 shrink-0" aria-hidden />{event.time}</p>
                        <p className="mt-1 flex items-center gap-2 text-sm text-slate-600"><MapPin className="size-4 shrink-0" aria-hidden />{event.location}</p>
                        {event.description ? <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{event.description}</p> : null}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>

          {unplacedEvents.length ? (
            <p className="mt-4 text-sm text-slate-600">
              {unplacedEvents.length} event(s) do not have a specific date and cannot be placed on the month grid: {unplacedEvents.map((event) => event.title).join(", ")}.
            </p>
          ) : null}
          {loading ? <p className="mt-5 text-center text-sm text-slate-600">Loading published events...</p> : null}
          {!loading && !loadError && events.length === 0 ? <p className="mt-5 text-center text-sm text-slate-600">There are no published events yet. Please check back soon.</p> : null}
        </div>
      </section>

      <section className="bg-orange-50 py-12 text-center md:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-full bg-orange-100 text-orange-700">
            <CalendarDays className="size-8" aria-hidden />
          </div>
          <h2 className="mb-4 text-3xl font-semibold text-slate-900">Stay connected</h2>
          <p className="mx-auto mb-7 max-w-2xl text-lg text-slate-700">Subscribe to parish events and receive updates in your calendar app.</p>
          <a
            href={apiUrl("/api/public/events.ics")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-8 py-3 font-medium text-white shadow-sm transition-colors hover:bg-orange-700"
          >
            <CalendarPlus className="size-5" aria-hidden />
            Subscribe to Calendar
          </a>
          <p className="mt-3 text-sm text-slate-500">Add the parish calendar to Google Calendar, Apple Calendar, or Outlook.</p>
        </div>
      </section>
    </div>
  );
}
