/**
 * A week later, one question. Something came home and there was no empty spot for it: where is it
 * now? It is asked once, about one thing at a time, and every answer is as good as the others.
 */
import { list, put } from "../data";
import { daysBetween } from "../time";
import type { Change, Data, DateKey, EndedUp, Id, Ms, PauseRecord } from "../types";
import { decidedOn } from "./decided";

/** Long enough for it to find a place. */
const AFTER_DAYS = 7;
/** Later than this the question would come out of nowhere. Both are guesses, not tested. */
const UNTIL_DAYS = 28;

export const cameHome = (p: PauseRecord): boolean =>
  p.outcome === "took" || p.waitResult === "took";

/** The thing to ask about today, or null. Only one they said there was no empty spot for. */
export function thingToAskAbout(data: Data, today: DateKey): PauseRecord | null {
  const due = list(data, "pauses").filter((p) => {
    if (!cameHome(p) || p.practiceTrip || p.endedUp || p.answers.whereLive !== "no") return false;
    const days = daysBetween(decidedOn(p) ?? today, today);
    return days >= AFTER_DAYS && days <= UNTIL_DAYS;
  });
  return due[0] ?? null;
}

/** What they say, or "skipped". Either way it is not asked again, and nothing is earned or lost. */
export function answerEndedUp(data: Data, id: Id, endedUp: EndedUp | "skipped", now: Ms): Change[] {
  const pause = data.pauses[id];
  if (!pause || !cameHome(pause) || pause.endedUp === endedUp) return [];
  // `updatedAt` was the day it was decided. That day must not move, or it would come in twice.
  const decided = pause.waitResult ? { decidedOn: decidedOn(pause)! } : null;
  return [put("pauses", { ...pause, ...decided, endedUp, updatedAt: now })];
}
