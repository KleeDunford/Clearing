/** The day a Maybe box comes up. */
import { letterDay } from "../safety/letter";
import { addDays, isDateKey } from "../time";
import type { Data, DateKey } from "../types";

/** Long enough to find out, short enough to remember. A guess, and always adjustable. */
export const MAYBE_DAYS = 30;
export const maybeRevisitDate = (today: DateKey, days = MAYBE_DAYS): DateKey =>
  addDays(today, days);

/**
 * The day before the one in a letter about their home, when that comes sooner than the usual time: a
 * box that comes up after an inspection comes up too late. Null when there is no such day.
 */
export function dayBeforeLetter(data: Data, today: DateKey): DateKey | null {
  const letter = letterDay(data);
  const before = letter && addDays(letter, -1);
  return before && before > today && before < maybeRevisitDate(today) ? before : null;
}
/** The day that is filled in for a box. */
export const maybeDayFor = (data: Data, today: DateKey): DateKey =>
  dayBeforeLetter(data, today) ?? maybeRevisitDate(today);

/** A day to be asked on has to be a real one, after today. For every "Pick a day" (Pause, too). */
export const canAskOn = (date: DateKey | null, today: DateKey): date is DateKey =>
  isDateKey(date) && date > today;
