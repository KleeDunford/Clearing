import { daysBetween, formatDate } from "@clearing/core";
import type { DateKey } from "@clearing/core";

/** Most of a year back, "June" could be this one or the last, so the year is said too. */
const year = (date: DateKey, today: DateKey) =>
  daysBetween(date, today) > 300 ? ("numeric" as const) : undefined;

/** "June 14", or "June 14, 2026". */
export const dayName = (date: DateKey, today: DateKey) =>
  formatDate(date, { month: "long", day: "numeric", year: year(date, today) });

/** "Jun 14", for the narrow foot of a chart. */
export const dayShort = (date: DateKey, today: DateKey) =>
  formatDate(date, { month: "short", day: "numeric", year: year(date, today) });

/** "January", or "January 2026". */
export const monthName = (date: DateKey, today: DateKey) =>
  formatDate(date, { month: "long", year: year(date, today) });
