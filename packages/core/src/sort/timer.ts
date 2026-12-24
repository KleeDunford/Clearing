/**
 * Time spent sorting. It counts up and that is all: no alarm, no target, no hurry (X3). It is a
 * start time plus what was already counted, so it is still right after the app has been closed.
 */
import { HOUR_MS } from "../time";
import type { Ms } from "../types";

export interface SortTimer {
  /** When it was last started. Null while it is stopped. */
  startedAt: Ms | null;
  /** Counted before that. */
  counted: Ms;
}
export const NEW_TIMER: SortTimer = { startedAt: null, counted: 0 };

/**
 * One stretch never counts for more than this. If the phone was put down and forgotten, the
 * record says two hours, not a whole night. A guess, not tested.
 */
export const LONGEST_STRETCH = 2 * HOUR_MS;
/** The page notices an hour of sorting once, whatever they had picked. */
export const HOUR_IN = HOUR_MS;

/** Milliseconds sorted so far. */
export function sortedFor(timer: SortTimer, now: Ms): Ms {
  if (timer.startedAt === null) return timer.counted;
  return timer.counted + Math.min(LONGEST_STRETCH, Math.max(0, now - timer.startedAt));
}
export function startTimer(timer: SortTimer, now: Ms): SortTimer {
  return timer.startedAt === null ? { ...timer, startedAt: now } : timer;
}
export function stopTimer(timer: SortTimer, now: Ms): SortTimer {
  return { startedAt: null, counted: sortedFor(timer, now) };
}
/**
 * The timer of a sort that was left open, as it is now. If nobody stopped it and it can't still be
 * running, it stopped when the app was last seen there.
 */
export const timerNow = (timer: SortTimer, lastSeen: Ms, now: Ms): SortTimer =>
  timer.startedAt === null || isCounting(timer, now) ? timer : stopTimer(timer, lastSeen);

/** Running, and not for so long that the phone must have been put down and forgotten. */
export const isCounting = (timer: SortTimer, now: Ms): boolean =>
  timer.startedAt !== null && now - timer.startedAt < LONGEST_STRETCH;
