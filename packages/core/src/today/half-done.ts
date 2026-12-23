/**
 * What somebody began and left, read from the records of the sort and the Pause, so that Today can hold it out to them by name. None of it is ever pressed: it is one quiet row.
 */
import { list, put, settingsOf } from "../data";
import { decidedOn } from "../pause/decided";
import { startedPlaces } from "../sort/places";
import { daysBetween } from "../time";
import type { Change, Data, DateKey, EndedUp, Id, Ms, PauseRecord } from "../types";

/** In a shared home, names can stay off the first screen anyone sees. */
export const nameFor = (data: Data, text: string): string | null =>
  settingsOf(data).discreet ? null : text.trim() || null;

/** A spot they were sorting and left with more to do. */
export interface PlaceLeft {
  /** Where to go on: the open sort, or a new one there. */
  route: string;
  /** In their words. Null when they gave none, or when names stay off this screen. */
  area: string | null;
  /** The name of the room it is in. */
  room: string | null;
  /** Whole minutes there so far. 0 is less than one. */
  minutes: number;
  /** Still open, so "sort a small area" leads to the same page. */
  open: boolean;
}

/** After this the spot is on the sort page, where it can wait as long as it likes. A guess (P11). */
const LEFT_FOR_DAYS = 7;

export function placeLeft(data: Data, today: DateKey): PlaceLeft | null {
  const [place] = startedPlaces(data);
  if (!place || daysBetween(place.lastOn, today) > LEFT_FOR_DAYS) return null;
  const { sortId, area, roomId, minutes, route } = place;
  return {
    route,
    area: nameFor(data, area),
    room: nameFor(data, data.rooms[roomId ?? ""]?.name ?? ""),
    minutes,
    open: sortId === null,
  };
}

/* ------------------------------------------------- what came home without a spot */

/** Long enough for it to find a place, and later than this the question comes out of nowhere. */
const ASK_FROM_DAYS = 7;
const ASK_UNTIL_DAYS = 28;

const cameHomeOn = (p: PauseRecord): DateKey | null =>
  p.outcome === "took" || p.waitResult === "took" ? decidedOn(p) : null;

/** Something that came home a week ago with no empty spot for it. Asked about once. */
export function withoutASpot(data: Data, today: DateKey): PauseRecord | null {
  const due = list(data, "pauses").filter((p) => {
    const since = cameHomeOn(p);
    if (!since || p.practiceTrip || p.endedUp || p.answers.whereLive !== "no") return false;
    const days = daysBetween(since, today);
    return days >= ASK_FROM_DAYS && days <= ASK_UNTIL_DAYS;
  });
  return due[0] ?? null;
}

/** What they say, or "skipped". Every answer is as good as the others, and it isn't asked again. */
export function sayWhereItIs(
  data: Data,
  pauseId: Id,
  endedUp: EndedUp | "skipped",
  now: Ms,
): Change[] {
  const pause = data.pauses[pauseId];
  const since = pause && cameHomeOn(pause);
  if (!pause || !since || pause.endedUp === endedUp) return [];
  // The day something was decided is read from `updatedAt`, so it is written down before that moves.
  const decided = pause.waitResult ? { decidedOn: since } : null;
  return [put("pauses", { ...pause, ...decided, endedUp, updatedAt: now })];
}

/** Takes the answer back, so the question returns. */
export function unsayWhereItIs(data: Data, pauseId: Id, now: Ms): Change[] {
  const pause = data.pauses[pauseId];
  if (!pause?.endedUp) return [];
  const { endedUp: _said, ...rest } = pause;
  return [put("pauses", { ...rest, updatedAt: now })];
}
