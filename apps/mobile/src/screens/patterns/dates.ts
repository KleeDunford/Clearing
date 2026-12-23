import { formatDate } from "@clearing/core";
import type { DateKey } from "@clearing/core";

/** The year is said once it is another one than now. */
const year = (date: DateKey, today: DateKey) =>
  date.slice(0, 4) === today.slice(0, 4) ? undefined : ("numeric" as const);

/** "June 14", or "June 14, 2026". */
export const dayName = (date: DateKey, today: DateKey) =>
  formatDate(date, { month: "long", day: "numeric", year: year(date, today) });

/** "Jun 14", for the narrow foot of a chart. */
export const dayShort = (date: DateKey, today: DateKey) =>
  formatDate(date, { month: "short", day: "numeric", year: year(date, today) });

/** "January", or "January 2026". */
export const monthName = (date: DateKey, today: DateKey) =>
  formatDate(date, { month: "long", year: year(date, today) });
