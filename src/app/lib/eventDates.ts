const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function parseEventDate(value: string): Date | null {
  const isoMatch = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const date = new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]), 12);
    return date.getFullYear() === Number(isoMatch[1]) && date.getMonth() === Number(isoMatch[2]) - 1 && date.getDate() === Number(isoMatch[3])
      ? date
      : null;
  }

  const legacyMatch = value.match(/^([A-Za-z]+) (\d{1,2})(?:-\d{1,2})?, (\d{4})$/);
  if (!legacyMatch) return null;
  const month = MONTH_NAMES.findIndex((name) => name.toLowerCase() === legacyMatch[1].toLowerCase());
  if (month < 0) return null;
  const day = Number(legacyMatch[2]);
  const year = Number(legacyMatch[3]);
  const date = new Date(year, month, day, 12);
  return date.getFullYear() === year && date.getMonth() === month && date.getDate() === day ? date : null;
}

export function eventDateInputValue(value: string): string {
  const date = parseEventDate(value);
  return date ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}` : "";
}

export function eventDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function formatEventDate(value: string): string {
  const date = parseEventDate(value);
  return date
    ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(date)
    : value;
}

export function formatEventDateWithWeekday(value: string): string {
  const date = parseEventDate(value);
  return date
    ? new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "short", year: "numeric" }).format(date)
    : value;
}

export function formatEventTime(value: string): string {
  const range = value.trim().match(/^(\d{1,2}:\d{2})\s*(AM|PM)\s*-\s*(\d{1,2}:\d{2})\s*(AM|PM)$/i);
  if (!range) return value;

  const [, startTime, startPeriod, endTime, endPeriod] = range;
  const start = startPeriod.toLocaleUpperCase();
  const end = endPeriod.toLocaleUpperCase();
  return start === end
    ? `${startTime}–${endTime} ${end}`
    : `${startTime} ${start}–${endTime} ${end}`;
}
