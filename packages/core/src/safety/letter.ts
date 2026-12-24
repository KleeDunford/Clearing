/**
 * The day in a letter about their home: an inspection, or a hearing. Null when there is no letter
 * that is still open, or no day in it.
 */
import { safetyOf } from "../data";
import type { Data, DateKey, Ms } from "../types";

interface Letter {
  day: DateKey | null;
  settledAt?: Ms;
}

export function letterDay(data: Data): DateKey | null {
  const { letters = [] } = safetyOf(data) as { letters?: Letter[] };
  const last = letters.at(-1);
  return last && !last.settledAt ? last.day : null;
}
