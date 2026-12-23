import { formatDate } from "@clearing/core";
import type { DateKey } from "@clearing/core";
import { useToday } from "@/data";

/** "January 5", with the year once it is another one. */
export function useDay(): (date: DateKey) => string {
  const year = useToday().slice(0, 4);
  return (date) =>
    formatDate(date, {
      month: "long",
      day: "numeric",
      year: date.startsWith(year) ? undefined : "numeric",
    });
}
