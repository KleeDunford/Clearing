import { formatDate } from "@clearing/core";
import type { DateKey } from "@clearing/core";
import { useToday } from "@/data";

/** Which words a day takes. It changes by itself at 4 am, when today becomes yesterday. */
export const useWhen = (date: DateKey) => (date === useToday() ? "today" : "yesterday");

/** "Tuesday, January 5", with the year once that is another one. */
export const dateName = (date: DateKey, today: DateKey) =>
  formatDate(date, {
    weekday: "long",
    month: "long",
    day: "numeric",
    ...(date.slice(0, 4) !== today.slice(0, 4) && { year: "numeric" }),
  });
