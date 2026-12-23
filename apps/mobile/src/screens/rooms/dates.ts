import type { DateKey } from "@clearing/core";
import { useToday } from "@/data";
import { dayName } from "../patterns/dates";

/** "December 30", with the year once that leaves a doubt. */
export function useDay(): (date: DateKey) => string {
  const today = useToday();
  return (date) => dayName(date, today);
}
