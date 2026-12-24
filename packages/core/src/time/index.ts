/**
 * The journal day. Local calendar date, but the hours before 4 am belong to the day before, so a
 * reflection written at 1 am counts for the evening it is about. Pure: the time is always passed in.
 * (Pattern from Dashwood, packages/core/src/time/journal-day.ts.)
 */
import type { DateKey, DayPart, Ms } from "../types";

export const DAY_CUTOFF_HOUR = 4;
export const MINUTE_MS = 60_000;
export const HOUR_MS = 60 * MINUTE_MS;
export const DAY_MS = 24 * HOUR_MS;

function key(y: number, m: number, d: number): DateKey {
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** The journal date for a moment, in the device's local time. */
export function journalDateFor(now: Ms): DateKey {
  const d = new Date(now);
  if (d.getHours() < DAY_CUTOFF_HOUR) d.setDate(d.getDate() - 1);
  return key(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

/** Whole days since the epoch for a date key. Calendar math in UTC, so DST can't move it. */
export function dayNumber(date: DateKey): number {
  const [y = 1970, m = 1, d = 1] = date.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / DAY_MS);
}

export function addDays(date: DateKey, n: number): DateKey {
  const d = new Date((dayNumber(date) + n) * DAY_MS);
  return key(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

/** Whole days from `a` to `b`: positive when b is later. */
export function daysBetween(a: DateKey, b: DateKey): number {
  return dayNumber(b) - dayNumber(a);
}

/** 0 = Sunday. */
export function weekdayOf(date: DateKey): number {
  return (((dayNumber(date) + 4) % 7) + 7) % 7;
}

export function dayPartFor(now: Ms): DayPart {
  const h = new Date(now).getHours();
  if (h >= 5 && h < 11) return "morning";
  if (h >= 11 && h < 14) return "midday";
  if (h >= 14 && h < 18) return "afternoon";
  if (h >= 18 && h < 22) return "evening";
  return "night";
}

/** "Tuesday, January 5". Noon local time, so the calendar date never shifts. */
export function formatDate(
  date: DateKey,
  options: Intl.DateTimeFormatOptions = { weekday: "long", month: "long", day: "numeric" },
): string {
  const [y = 1970, m = 1, d = 1] = date.split("-").map(Number);
  return new Date(y, m - 1, d, 12).toLocaleDateString("en-US", options);
}

export function isDateKey(value: unknown): value is DateKey {
  return (
    typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && addDays(value, 0) === value
  );
}
