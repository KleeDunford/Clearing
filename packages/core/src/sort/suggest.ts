/**
 * What to sort next: graded practice on the person's own numbers (F11, F14). It goes up one small
 * step after two sessions like it ended bearable, down one after a very hard one, and else stays.
 * It is an offer. They can pick anything, and the next offer follows from what they picked.
 *
 * Every number and the order of the ladder are guesses, not tested.
 */
import { list } from "../data";
import { DAY_MS } from "../time";
import type { Data, Ms, SortCategory, SortSession } from "../types";

/** Easiest first: things with no story, then everyday things, then things with a person in them. */
export const SORT_LADDER: readonly SortCategory[] = [
  "rubbish",
  "packaging",
  "junkMail",
  "expiredFood",
  "clothes",
  "kitchen",
  "books",
  "electronics",
  "craft",
  "papers",
  "gifts",
  "keepsakes",
];
export const FIRST_TRY_MINUTES = 2;
export const SORT_MINUTES = [10, 15, 25] as const;

/** Discomfort at the end of a session, 0 to 10. The peak can be high: coming down is the point. */
export const BEARABLE_END = 4;
export const VERY_HARD_END = 8;
/** The latest ones at a step that have to end bearable before the next step is offered. */
export const SESSIONS_TO_STEP_UP = 2;
/** After this long away, start with a short one. */
export const EASE_IN_AFTER_DAYS = 30;
/** How far up the ladder a longer session is offered: 15 minutes from the 2nd kind, 25 from the 5th. */
const LONGER_FROM: Record<number, number> = { 10: 1, 15: 4 };

export type SuggestionReason =
  | "first"
  /** The two-minute one is behind them. */
  | "afterShort"
  | "again"
  | "longer"
  | "harder"
  /** The last one was very hard. */
  | "gentler"
  /** It has been a while. */
  | "easeIn";

export interface SortSuggestion {
  category: SortCategory;
  minutes: number;
  reason: SuggestionReason;
}

export function suggestSession(data: Data, now: Ms): SortSuggestion {
  const sessions = list(data, "sorts").reverse();
  const last = sessions[0];
  if (!last) return { category: "rubbish", minutes: FIRST_TRY_MINUTES, reason: "first" };

  const { category, plannedMinutes: minutes } = last;
  const rung = SORT_LADDER.indexOf(category);
  // With no rating for the end, the hardest moment is the best there is to go on.
  const landed = last.end ?? last.peak ?? 0;
  if (landed >= VERY_HARD_END) return { ...stepDown(rung, minutes), reason: "gentler" };
  if (minutes < SORT_MINUTES[0]) {
    if (landed > BEARABLE_END) return { category, minutes, reason: "again" };
    // The try in the welcome is with any one thing. A first real session starts with the easiest kind.
    const kind = SORT_LADDER[Math.max(rung, 0)] ?? category;
    // Nothing was rated, which is also how "It's too much right now" can end, however long it
    // took. Nobody is offered five times as much on that.
    if (last.end === null && last.peak === null)
      return { category: kind, minutes, reason: rung < 0 ? "first" : "again" };
    return { category: kind, minutes: SORT_MINUTES[0], reason: "afterShort" };
  }
  if (now - last.createdAt > EASE_IN_AFTER_DAYS * DAY_MS)
    return { category, minutes: SORT_MINUTES[0], reason: "easeIn" };

  const atThisStep = sessions
    .filter((s) => s.category === category && s.plannedMinutes === minutes)
    .slice(0, SESSIONS_TO_STEP_UP);
  const ready = atThisStep.length === SESSIONS_TO_STEP_UP && atThisStep.every(endedBearable);
  if (!ready) return { category, minutes, reason: "again" };

  // One thing changes at a time: longer, or a harder kind, never both. Someone who finishes before
  // the time does not need more time. "Mixed" is not on the ladder, so it can only get longer.
  const longer = SORT_MINUTES.find((m) => m > minutes);
  const usesTheTime = atThisStep.every((s) => !s.stoppedEarly);
  if (longer && usesTheTime && (rung < 0 || rung >= (LONGER_FROM[minutes] ?? 0)))
    return { category, minutes: longer, reason: "longer" };
  const harder = rung < 0 ? undefined : SORT_LADDER[rung + 1];
  return harder
    ? { category: harder, minutes, reason: "harder" }
    : { category, minutes, reason: "again" };
}

const endedBearable = (s: SortSession) => s.end !== null && s.end <= BEARABLE_END;

/** Shorter if it can be, otherwise an easier kind, otherwise the two-minute try. */
function stepDown(rung: number, minutes: number): Omit<SortSuggestion, "reason"> {
  const category = SORT_LADDER[rung] ?? "mixed";
  const shorter = SORT_MINUTES.filter((m) => m < minutes).pop();
  if (shorter) return { category, minutes: shorter };
  const easier = SORT_LADDER[Math.max(rung, 1) - 1] ?? category;
  return easier === category
    ? { category, minutes: FIRST_TRY_MINUTES }
    : { category: easier, minutes };
}
