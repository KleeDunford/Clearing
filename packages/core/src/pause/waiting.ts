/** Things they chose to wait on: the days to offer, when one comes up again, and what they say then. */
import { list, put } from "../data";
import { addDays, DAY_CUTOFF_HOUR, HOUR_MS, isDateKey, journalDateFor } from "../time";
import { eveningStarts } from "../today/evening";
import type { Change, Data, DateKey, Id, Ms, PauseRecord, Place } from "../types";
import { answersOf, suggestVerdict } from "./answers";
import type { VerdictReason } from "./answers";
import { keepDay } from "./decided";
import { asksRoute, routeOf } from "./places";

/* ------------------------------------------------------------ the days to offer */

export type WaitDay = "today" | "tomorrow" | "week";

/** A day, and for "later today" the moment on it. */
export interface WaitTime {
  waitUntil: DateKey;
  waitFrom: Ms | null;
}

/** Where somebody else may have it by tomorrow, or nobody has said where it is. */
const MAY_BE_GONE: readonly (Place | null)[] = [
  "post",
  "thrift",
  "curbside",
  "freeTable",
  "person",
  "other",
  null,
];
/** Next week these are over, whoever has it. */
const OVER_BY_NEXT_WEEK: readonly (Place | null)[] = ["thrift", "curbside", "freeTable"];

export const mayBeGone = (place: Place | null): boolean => MAY_BE_GONE.includes(place);

/** Guesses. Long enough to have given it time, and early enough to be seen before bed. */
const GIVE_IT_MS = 2 * HOUR_MS;
const LAST_HOUR = 22;

/** When "later today" is: this evening, and never within two hours. Null when it is too late for it. */
export function laterToday(data: Data, now: Ms): Ms | null {
  const at = new Date(now);
  if (at.getHours() < DAY_CUTOFF_HOUR) return null;
  const [hours = 18, minutes = 0] = eveningStarts(data).split(":").map(Number);
  const from = Math.max(new Date(now).setHours(hours, minutes, 0, 0), now + GIVE_IT_MS);
  return from <= new Date(now).setHours(LAST_HOUR, 0, 0, 0) ? from : null;
}

/**
 * The days to offer for a thing in this place, and the one to suggest. Where it may be gone by then
 * none is suggested, and there is "later today" as well while the day still has an evening in it.
 */
export function waitingAt(
  data: Data,
  place: Place | null,
  now: Ms,
): { days: ({ day: WaitDay } & WaitTime)[]; suggested: WaitDay | null } {
  const today = journalDateFor(now);
  const tonight = mayBeGone(place) ? laterToday(data, now) : null;
  const days = [
    ...(tonight ? [{ day: "today" as const, waitUntil: today, waitFrom: tonight }] : []),
    { day: "tomorrow" as const, waitUntil: addDays(today, 1), waitFrom: null },
    ...(OVER_BY_NEXT_WEEK.includes(place)
      ? []
      : [{ day: "week" as const, waitUntil: addDays(today, 7), waitFrom: null }]),
  ];
  return { days, suggested: mayBeGone(place) ? null : "tomorrow" };
}

/** Today will do: it is then on Today until they decide. */
export const canWaitUntil = (date: DateKey | null, today: DateKey): date is DateKey =>
  isDateKey(date) && date >= today;

/* ------------------------------------------------------------------- the list */

export interface WaitingThing {
  pause: PauseRecord;
  due: boolean;
}

const isWaiting = (p: PauseRecord) => p.outcome === "waiting" && p.waitResult === null;

/** Things they chose to wait on and have not decided since. Due ones first, then by date. */
export function waitingList(data: Data, now: Ms): WaitingThing[] {
  const today = journalDateFor(now);
  const until = (p: PauseRecord) => p.waitUntil ?? "";
  return list(data, "pauses")
    .filter(isWaiting)
    .sort((a, b) => (until(a) < until(b) ? -1 : until(a) > until(b) ? 1 : 0))
    .map((pause) => ({ pause, due: until(pause) <= today && (pause.waitFrom ?? 0) <= now }))
    .sort((a, b) => Number(b.due) - Number(a.due));
}

/** What they said themselves on the day, to say back when it comes up: codes, and their own words. */
export function saidThen(pause: PauseRecord): { reasons: VerdictReason[]; words: string } {
  return { reasons: suggestVerdict(answersOf(pause)).reasons, words: pause.messageToSelf.trim() };
}

/** Its name, or where it was. For one they put on the list in a hurry, and for a slip. */
export function nameWaiting(
  data: Data,
  id: Id,
  { item, place }: { item: string; place: Place | null },
  now: Ms,
): Change[] {
  const pause = data.pauses[id];
  if (!pause) return [];
  const { placeSkipped, ...rest } = pause;
  const known = placeSkipped ? null : pause.place;
  const where =
    place === known
      ? placeSkipped && { placeSkipped }
      : place && {
          place,
          route: routeOf({ place, route: asksRoute({ place }) ? pause.route : null }),
        };
  const name = item.trim();
  if (name === pause.item && place === known) return [];
  return [put("pauses", { ...rest, ...where, ...keepDay(pause), item: name, updatedAt: now })];
}

/**
 * What they decided in the end. Leaving it and getting it are the same kind of answer. `updatedAt`
 * is then the day it was decided, so giving the same answer twice changes nothing.
 */
export function resolveWaiting(data: Data, id: Id, result: "left" | "took", now: Ms): Change[] {
  const pause = data.pauses[id];
  if (pause?.outcome !== "waiting" || pause.waitResult === result) return [];
  const { decidedOn: _, ...rest } = pause;
  return [put("pauses", { ...rest, waitResult: result, updatedAt: now })];
}

/** Still not sure: ask again another time. It also takes an answer back. */
export function waitLonger(
  data: Data,
  id: Id,
  { waitUntil, waitFrom }: WaitTime,
  now: Ms,
): Change[] {
  const pause = data.pauses[id];
  if (pause?.outcome !== "waiting") return [];
  const { waitFrom: _, ...rest } = pause;
  return [
    put("pauses", {
      ...rest,
      waitUntil,
      ...(waitFrom ? { waitFrom } : null),
      waitResult: null,
      updatedAt: now,
    }),
  ];
}
