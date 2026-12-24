import { daysBetween, formatDate } from "@clearing/core";
import type { DateKey } from "@clearing/core";
import { useToday } from "@/data";

export type When = "today" | "yesterday";

/** Which words a day takes. It changes by itself at 4 am, when today becomes yesterday. */
export const useWhen = (date: DateKey): When => (date === useToday() ? "today" : "yesterday");

/** "Tuesday, January 5". Once that could be another year's: "January 5, 2026". */
export const dateName = (date: DateKey, today: DateKey) =>
  daysBetween(date, today) < 300
    ? formatDate(date)
    : formatDate(date, { month: "long", day: "numeric", year: "numeric" });
