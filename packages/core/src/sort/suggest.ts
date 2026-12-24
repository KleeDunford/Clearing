/**
 * How long the next sort could be: graded practice on the person's own numbers (F11, F14). It goes
 * up one small step after two sessions like it ended bearable, down one after a very hard one, and
 * else stays. It is an offer. They can pick anything, and the next offer follows from what they picked.
 *
 * The kind of things always starts at "a bit of everything": a guess at what is in a drawer the app
 * has never seen is wrong more often than right. A harder kind is only ever an idea.
 *
 * Every number and the order of the ladder are guesses, not tested.
 */
import { list } from "../data";
import { DAY_MS } from "../time";
import type { Data, Ms, SortCategory, SortSession } from "../types";

/**
 * Easiest first, and what most homes have most of before the rest: things with no story, then
 * everyday things, then things with a person in them. The app lists them in this order.
 */
export const SORT_LADDER: readonly SortCategory[] = [
  "rubbish",
  "junkMail",
  "packaging",
  "expiredFood",
  "clothes",
  "newThings",
  "kitchen",
  "papers",
  "books",
  "electronics",
  "tools",
  "craft",
  "furniture",
  "gifts",
  "keepsakes",
];
export const FIRST_TRY_MINUTES = 2;
export const SORT_MINUTES = [10, 15, 25] as const;
/** "Until I stop" is a number like the others: a whole day, which nobody gets to. */
export const UNTIL_I_STOP = 24 * 60;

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
  /** They stopped in the middle, before the time, and said nothing about how it was. */
  | "shorter"
  /** The last one was very hard. */
  | "gentler"
  /** It has been a while, or a short one was too much. */
  | "easeIn";

export interface SortSuggestion {
  minutes: number;
  reason: SuggestionReason;
  /** For "harder": the next kind they could try. */
  idea?: SortCategory;
}

export function suggestSession(data: Data, now: Ms): SortSuggestion {
  // One thing they were stuck on took no time, and says nothing about how long a sort can be.
  const sessions = list(data, "sorts")
    .filter((s) => s.plannedMinutes > 0)
    .reverse();
  const last = sessions[0];
  if (!last) return { minutes: FIRST_TRY_MINUTES, reason: "first" };

  const { category, plannedMinutes: minutes } = last;
  const unrated = last.end === null && last.peak === null;
  // With no rating for the end, the hardest moment is the best there is to go on.
  const landed = last.end ?? last.peak ?? 0;
  if (landed >= VERY_HARD_END) return { minutes: shorterThan(minutes), reason: "gentler" };
  if (minutes < SORT_MINUTES[0]) {
    // Nothing said is also how "It's too much right now" ends. Nobody is offered five times as much
    // on that.
    if (last.leaveAlone === "tooMuch" && unrated) return { minutes, reason: "easeIn" };
    if (landed > BEARABLE_END || unrated)
      return { minutes, reason: last.firstTry && unrated ? "first" : "again" };
    return { minutes: SORT_MINUTES[0], reason: "afterShort" };
  }
  if (now - last.createdAt > EASE_IN_AFTER_DAYS * DAY_MS)
    return { minutes: SORT_MINUTES[0], reason: "easeIn" };
  // Sorting "until I stop" is never too early to stop, and it can be too much.
  if (unrated && last.unfinished && (last.stoppedEarly || last.leaveAlone === "tooMuch"))
    return { minutes: shorterThan(minutes), reason: "shorter" };

  const atThisStep = sessions
    .filter((s) => s.category === category && s.plannedMinutes === minutes)
    .slice(0, SESSIONS_TO_STEP_UP);
  const ready = atThisStep.length === SESSIONS_TO_STEP_UP && atThisStep.every(endedBearable);
  if (!ready) return { minutes, reason: "again" };

  // One thing changes at a time: longer, or a harder kind, never both. Someone who finishes before
  // the time does not need more time. "Mixed" is not on the ladder, so it can only get longer.
  const rung = SORT_LADDER.indexOf(category);
  const longer = SORT_MINUTES.find((m) => m > minutes);
  const usesTheTime = atThisStep.every((s) => !s.stoppedEarly);
  if (longer && usesTheTime && (rung < 0 || rung >= (LONGER_FROM[minutes] ?? 0)))
    return { minutes: longer, reason: "longer" };
  const idea = rung < 0 ? undefined : SORT_LADDER[rung + 1];
  return idea ? { minutes, reason: "harder", idea } : { minutes, reason: "again" };
}

const endedBearable = (s: SortSession) => s.end !== null && s.end <= BEARABLE_END;

/** The next length down, and under the shortest the two-minute try. */
const shorterThan = (minutes: number): number =>
  SORT_MINUTES.filter((m) => m < minutes).pop() ?? FIRST_TRY_MINUTES;
