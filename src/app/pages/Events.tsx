import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { CalendarDays, CalendarPlus, ChevronLeft, ChevronRight, Clock, MapPin } from "lucide-react";
import { apiUrl } from "@/lib/apiBase";
import PageHeader from "../components/PageHeader";
import MediaImage from "../components/MediaImage";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";
import { eventDateKey, formatEventDate, formatEventDateWithWeekday, formatEventTime, parseEventDate } from "../lib/eventDates";

type ChurchEvent = {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  description: string;
  category: string;
  imageUrl: string;
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function categoryColor() {
  return "bg-orange-700";
}

function isWeeklyWorshipEvent(event: ChurchEvent) {
  return event.id.startsWith("weekly-worship-");
}

function calendarEventLabel(event: ChurchEvent) {
  if (event.id.startsWith("weekly-worship-english-")) return "English 6:00";
  if (event.id.startsWith("weekly-worship-chichewa-")) return "Chichewa 8:00";
  return event.title;
}

function isUnconfirmed(value: string) {
  return !value.trim() || value.trim().toLocaleLowerCase() === "to be confirmed";
}

function isAllDayEvent(event: ChurchEvent) {
  return event.time.trim().toLocaleLowerCase() === "all day";
}

function eventDetailsConfirmation(event: ChurchEvent) {
  const timeUnconfirmed = isUnconfirmed(event.time);
  const venueUnconfirmed = isUnconfirmed(event.location);
  if (timeUnconfirmed && venueUnconfirmed) return "Time and venue to be confirmed";
  if (timeUnconfirmed) return "Time to be confirmed";
  if (venueUnconfirmed) return "Venue to be confirmed";
  return null;
}

function calendarGridStart(month: Date) {
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1);
  const gridStart = new Date(firstDay);
  gridStart.setDate(firstDay.getDate() - firstDay.getDay());
  return gridStart;
}

function weeklyWorshipEvents(startDate: Date, dayCount: number): ChurchEvent[] {
  const firstSunday = new Date(startDate);
  firstSunday.setDate(firstSunday.getDate() + ((7 - firstSunday.getDay()) % 7));
  const services: ChurchEvent[] = [];

  for (let dayOffset = 0; dayOffset < dayCount; dayOffset += 7) {
    const date = new Date(firstSunday);
    date.setDate(firstSunday.getDate() + dayOffset);
    const dateKey = eventDateKey(date);
    services.push(
      {
        id: `weekly-worship-english-${dateKey}`,
        title: "Sunday Worship Service (English)",
        date: dateKey,
        time: "6:00–8:00 AM",
        location: "Mulanje Mission CCAP",
        description: "Weekly English-language worship service.",
        category: "Worship",
        imageUrl: "",
      },
      {
        id: `weekly-worship-chichewa-${dateKey}`,
        title: "Sunday Worship Service (Chichewa)",
        date: dateKey,
        time: "8:00–10:00 AM",
        location: "Mulanje Mission CCAP",
        description: "Weekly Chichewa-language worship service.",
        category: "Worship",
        imageUrl: "",
      },
    );
  }

  return services;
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
        const initialEvent = datedEvents.find((entry) => entry.date >= today);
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
    for (const event of [...events, ...weeklyWorshipEvents(calendarGridStart(month), 42)]) {
      const date = parseEventDate(event.date);
      if (!date) continue;
      const key = eventDateKey(date);
      grouped.set(key, [...(grouped.get(key) ?? []), event]);
    }
    return grouped;
  }, [events, month]);
  const unplacedEvents = events.filter((event) => !parseEventDate(event.date));

  const calendarDays = useMemo(() => {
    const gridStart = calendarGridStart(month);
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(gridStart);
      date.setDate(gridStart.getDate() + index);
      return date;
    });
  }, [month]);
  const selectedEvents = eventsByDate.get(eventDateKey(selectedDate)) ?? [];
  const upcomingMobileEvents = [...events, ...weeklyWorshipEvents(today, 42)]
    .map((event) => ({ event, date: parseEventDate(event.date) }))
    .filter((entry): entry is { event: ChurchEvent; date: Date } => entry.date !== null && entry.date >= today)
    .sort((left, right) => left.date.getTime() - right.date.getTime());
  const datedEvents = events
    .map((event) => ({ event, date: parseEventDate(event.date) }))
    .filter((entry): entry is { event: ChurchEvent; date: Date } => entry.date !== null)
    .sort((left, right) => left.date.getTime() - right.date.getTime());
  const featuredEvent = datedEvents.find((entry) => entry.date >= today)?.event ?? null;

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
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="rounded-lg bg-gradient-to-br from-orange-700 to-amber-900 p-8 text-white md:p-10">
              <p className="mb-3 inline-flex rounded-full bg-white px-3 py-1 text-sm text-orange-700">Featured event</p>
              {featuredEvent.imageUrl ? <MediaImage src={featuredEvent.imageUrl} alt="" sizes="(max-width: 768px) 100vw, 1120px" className="mb-5 max-h-72 w-full rounded-lg object-cover" /> : null}
              <h2 className="mb-4 text-3xl font-semibold md:text-4xl">{featuredEvent.title}</h2>
              <div className="mb-5 grid gap-3 md:grid-cols-3">
                <p className="flex items-center gap-2"><CalendarDays size={18} aria-hidden />{formatEventDate(featuredEvent.date)}</p>
                {!isUnconfirmed(featuredEvent.time) ? <p className="flex items-center gap-2"><Clock size={18} aria-hidden />{formatEventTime(featuredEvent.time)}</p> : null}
                {!isUnconfirmed(featuredEvent.location) ? <p className="flex items-center gap-2"><MapPin size={18} aria-hidden />{featuredEvent.location}</p> : null}
                {eventDetailsConfirmation(featuredEvent) ? (
                  <p className="flex items-center gap-2">
                    {isUnconfirmed(featuredEvent.time) ? <Clock size={18} aria-hidden /> : <MapPin size={18} aria-hidden />}
                    {eventDetailsConfirmation(featuredEvent)}
                  </p>
                ) : null}
              </div>
              {featuredEvent.description ? <p className="mb-5 text-amber-100">{featuredEvent.description}</p> : null}
              {!isUnconfirmed(featuredEvent.time) && !isAllDayEvent(featuredEvent) && !isUnconfirmed(featuredEvent.location) ? (
                <button
                  type="button"
                  onClick={() => { setRegistrationEvent(registrationEvent?.id === featuredEvent.id ? null : featuredEvent); setRegistrationMessage(null); }}
                  className="rounded-lg bg-white px-5 py-2.5 font-medium text-orange-700 hover:bg-orange-50"
                >
                  {registrationEvent?.id === featuredEvent.id ? "Close registration" : "Register"}
                </button>
              ) : null}
              {registrationEvent?.id === featuredEvent.id && !isAllDayEvent(featuredEvent) ? (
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
            <p className="eyebrow mb-2">What&apos;s on</p>
            <h2 className="text-3xl font-semibold text-slate-900">Events calendar</h2>
            <p className="mt-2 text-slate-600">See what&apos;s coming up at the parish.</p>
          </div>

          <div className="mb-4 divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm min-[700px]:hidden">
            {upcomingMobileEvents.map(({ event }) => (
              <article key={event.id} className="px-4 py-4">
                <h3 className="font-semibold text-slate-900">{event.title}</h3>
                <p className="mt-1 text-sm text-slate-700">
                  {formatEventDate(event.date)}{event.time ? ` · ${formatEventTime(event.time)}` : ""}
                </p>
                {event.location ? <p className="mt-1 text-sm text-slate-600">{event.location}</p> : null}
              </article>
            ))}
            {!loading && !loadError && upcomingMobileEvents.length === 0 ? (
              <p className="px-4 py-5 text-sm text-slate-600">There are no upcoming events yet.</p>
            ) : null}
          </div>

          <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm min-[700px]:block">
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
                          aria-label={formatEventDate(eventDateKey(date))}
                          aria-pressed={isSelected}
                          className={`mb-1 flex size-7 items-center justify-center rounded-full text-xs ${isToday ? "bg-orange-700 font-bold text-white" : isCurrentMonth ? "text-slate-800 hover:bg-slate-100" : "text-slate-400 hover:bg-slate-100"}`}
                        >
                          {date.getDate()}
                        </button>
                        <div className="space-y-1">
                          {dayEvents.slice(0, 3).map((event) => (
                            <button
                              key={event.id}
                              type="button"
                              onClick={() => setSelectedDate(date)}
                              title={`${event.title}${event.time ? ` · ${formatEventTime(event.time)}` : ""}`}
                              className={`block w-full truncate rounded-sm px-1 py-1 text-left text-[10px] leading-tight hover:brightness-110 ${isWeeklyWorshipEvent(event) ? "bg-orange-100 text-orange-900" : `${categoryColor()} text-white`} ${isCurrentMonth ? "" : "opacity-50"}`}
                            >
                              {calendarEventLabel(event)}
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
                {formatEventDateWithWeekday(eventDateKey(selectedDate))}
              </h3>
              {loading ? <p className="text-sm text-slate-600">Loading events...</p> : null}
              {!loading && !loadError && selectedEvents.length === 0 ? <p className="text-sm text-slate-600">No events scheduled for this day.</p> : null}
              <div className="grid gap-3">
                {selectedEvents.map((event) => (
                  <article key={event.id} className="rounded-lg border border-slate-200 p-4">
                    {event.imageUrl ? <MediaImage src={event.imageUrl} alt="" sizes="(max-width: 768px) 100vw, 33vw" className="mb-4 max-h-48 w-full rounded-md object-cover" /> : null}
                    <div className="flex items-start gap-3">
                      <span className={`mt-1.5 size-3 shrink-0 rounded-sm ${isWeeklyWorshipEvent(event) ? "bg-orange-200" : categoryColor()}`} aria-hidden />
                      <div className="min-w-0">
                        <h4 className="font-semibold text-slate-900">{event.title}</h4>
                        {event.category ? <p className="mt-1 text-xs font-medium text-orange-700">{event.category}</p> : null}
                        {!isUnconfirmed(event.time) ? <p className="mt-2 flex items-center gap-2 text-sm text-slate-600"><Clock className="size-4 shrink-0" aria-hidden />{formatEventTime(event.time)}</p> : null}
                        {!isUnconfirmed(event.location) ? <p className="mt-1 flex items-center gap-2 text-sm text-slate-600"><MapPin className="size-4 shrink-0" aria-hidden />{event.location}</p> : null}
                        {eventDetailsConfirmation(event) ? (
                          <p className="mt-2 flex items-center gap-2 text-sm text-slate-600">
                            {isUnconfirmed(event.time) ? <Clock className="size-4 shrink-0" aria-hidden /> : <MapPin className="size-4 shrink-0" aria-hidden />}
                            {eventDetailsConfirmation(event)}
                          </p>
                        ) : null}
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

      <section className="bg-white pb-0 pt-8 text-center md:pt-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="eyebrow mb-2">Updates</p>
          <h2 className="mb-4 text-3xl font-semibold text-slate-900">Stay connected</h2>
          <p className="mx-auto mb-4 max-w-2xl text-lg text-slate-700">Subscribe to parish events and receive updates in your calendar app.</p>
          <a
            href={apiUrl("/api/public/events.ics")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-orange-700 px-8 py-3 font-medium text-white shadow-sm transition-colors hover:bg-orange-800"
          >
            <CalendarPlus className="size-5" aria-hidden />
            Subscribe to Calendar
          </a>
          <p className="mt-2 text-sm text-slate-500">Add the parish calendar to Google Calendar, Apple Calendar, or Outlook.</p>
        </div>
      </section>
    </div>
  );
}
