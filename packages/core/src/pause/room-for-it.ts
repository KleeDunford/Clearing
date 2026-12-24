/**
 * Something came home and there is no empty spot for it. What would have to leave first, in their
 * words, goes on the plan to leave, and Today asks about it the next day like about any let-go pile.
 */
import { put } from "../data";
import { addDays, journalDateFor } from "../time";
import type { Change, Data, Id, LeavingPlan, Ms, PauseRecord } from "../types";
import { keepDay } from "./decided";

/** It is coming home, and by their own answer it has nowhere to go. */
export const needsRoom = (p: Pick<PauseRecord, "outcome" | "waitResult" | "answers">): boolean =>
  (p.outcome === "took" || p.waitResult === "took") && p.answers.whereLive === "no";

/** One tap: it is on the plan for tomorrow. The same words again change nothing. */
export function planToMakeRoom(data: Data, pauseId: Id, what: string, now: Ms): Change[] {
  const pause = data.pauses[pauseId];
  const text = what.trim();
  if (!pause || !text || (pause.letGoPlan && pause.letGoWhat === text)) return [];
  const letGoPlan: LeavingPlan = { way: null, when: addDays(journalDateFor(now), 1), done: false };
  const planned = { ...pause, ...keepDay(pause), letGoWhat: text, letGoPlan, updatedAt: now };
  return [put("pauses", planned)];
}

/** Takes it off again. */
export function dropMakeRoom(data: Data, pauseId: Id, now: Ms): Change[] {
  const pause = data.pauses[pauseId];
  if (!pause?.letGoPlan) return [];
  const { letGoWhat: _, letGoPlan: _plan, ...rest } = pause;
  return [put("pauses", { ...rest, updatedAt: now })];
}
