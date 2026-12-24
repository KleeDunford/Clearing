/**
 * What somebody began and left, read from the records of the sort and the Pause, so that Today can
 * hold it out to them by name. None of it is ever pressed: it is one quiet row, unless they are in
 * the middle of it.
 */
import { list, put, settingsOf } from "../data";
import { decidedOn, keepDay } from "../pause/decided";
import { restsFromSorting, startedPlaces } from "../sort/places";
import { addDays, daysBetween, journalDateFor } from "../time";
import type { Change, Data, DateKey, EndedUp, Id, Ms, PauseRecord } from "../types";

/** In a shared home, names can stay off the first screen anyone sees. */
export const nameFor = (data: Data, text: string): string | null =>
  settingsOf(data).discreet ? null : text.trim() || null;

/** A spot they are sorting this minute, or one they stopped with more to do. */
export interface PlaceLeft {
  /** The sort that ended there. Null while they are still in it. */
  sortId: Id | null;
  /** Where to go on: the open sort, or a new one there. */
  route: string;
  /** In their words. Null when they gave none, or when names stay off this screen. */
  area: string | null;
  /** The name of the room it is in. */
  room: string | null;
  /** Whole minutes there so far, 0 for less than one: the same number as in the sort. */
  minutes: number;
  /** They are sorting there right now, so this is something to go back to and not an offer. */
  running: boolean;
}

/** After this the spot is on the sort page, where it can wait as long as it likes. A guess (P11). */
const LEFT_FOR_DAYS = 3;

/**
 * The one they are in the middle of. Otherwise the latest they stopped for the day, from the day
 * after, and never one whose offer they put away. After a sort that was too much there is nothing
 * at all for some days. One they put down to go on with is not here: "I want to sort a small area"
 * is where it is held, by name.
 */
export function placeLeft(data: Data, now: Ms): PlaceLeft | null {
  const today = journalDateFor(now);
  const places = startedPlaces(data, undefined, now);
  const running = places.find((p) => p.running);
  const place =
    running ??
    (restsFromSorting(data, today)
      ? undefined
      : places.find((p) => {
          const days = daysBetween(p.lastOn, today);
          return p.sortId !== null && !p.leaveAlone && days > 0 && days <= LEFT_FOR_DAYS;
        }));
  if (!place) return null;
  const { sortId, area, roomId, minutes, route } = place;
  return {
    sortId,
    running: place.running,
    route,
    area: nameFor(data, area),
    room: nameFor(data, data.rooms[roomId ?? ""]?.name ?? ""),
    minutes,
  };
}

/* ------------------------------------------------- what came home without a spot */

/** Guesses. Time for it to find a place, and after four weeks the question comes out of nowhere. */
const ASK_FROM_DAYS = 4;
const ASK_UNTIL_DAYS = 28;
/** Not in the mail yet, and a week to send something back. Guesses. */
const ASK_AGAIN_DAYS = 7;
const SEND_BACK_DAYS = 7;

const cameHomeOn = (p: PauseRecord): DateKey | null =>
  p.outcome === "took" || p.waitResult === "took" ? decidedOn(p) : null;

/** Something that came home some days ago with no empty spot for it. Asked about once. */
export function withoutASpot(data: Data, today: DateKey): PauseRecord | null {
  const due = list(data, "pauses").filter((p) => {
    const since = cameHomeOn(p);
    if (!since || p.practiceTrip || p.endedUp || p.answers.whereLive !== "no") return false;
    // It hadn't come yet the last time. Then it goes by the day they were promised.
    if (p.askWhereOn && today < p.askWhereOn) return false;
    const days = daysBetween(p.askWhereOn ?? since, today);
    return days >= (p.askWhereOn ? 0 : ASK_FROM_DAYS) && days <= ASK_UNTIL_DAYS;
  });
  return due[0] ?? null;
}

/** It was ordered, or they never said where it was: it can still be on its way in the mail. */
export const mayComeByMail = (p: PauseRecord): boolean =>
  !!p.placeSkipped || p.place === "online" || p.place === "post";

/** "It hasn't come yet": the same question again, a week from now. "Not today": tomorrow. */
export const notHereYet = (data: Data, pauseId: Id, now: Ms): Change[] =>
  askAgainIn(ASK_AGAIN_DAYS, data, pauseId, now);
export const askWhereTomorrow = (data: Data, pauseId: Id, now: Ms): Change[] =>
  askAgainIn(1, data, pauseId, now);

function askAgainIn(days: number, data: Data, pauseId: Id, now: Ms): Change[] {
  const pause = data.pauses[pauseId];
  if (!pause || !cameHomeOn(pause)) return [];
  const askWhereOn = addDays(journalDateFor(now), days);
  return [put("pauses", { ...pause, ...keepDay(pause), askWhereOn, updatedAt: now })];
}

/**
 * "I'm sending it back": the thing itself is then on its way out like anything else that leaves, on
 * a day they can change on What's waiting. What was to make room for it no longer has to.
 */
function sendBack({ item }: PauseRecord, today: DateKey): Partial<PauseRecord> {
  const when = addDays(today, SEND_BACK_DAYS);
  return { letGoWhat: item, letGoPlan: { way: "return", when, done: false } };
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
  const back = endedUp === "sendingBack" ? sendBack(pause, journalDateFor(now)) : null;
  return [put("pauses", { ...pause, ...keepDay(pause), ...back, endedUp, updatedAt: now })];
}

/** Takes the answer back, so the question returns. `before` is the record as it was then. */
export function unsayWhereItIs(
  data: Data,
  pauseId: Id,
  now: Ms,
  before: Pick<PauseRecord, "letGoWhat" | "letGoPlan"> = {},
): Change[] {
  const pause = data.pauses[pauseId];
  if (!pause || (!pause.endedUp && !pause.askWhereOn)) return [];
  const { endedUp, askWhereOn: _on, letGoWhat, letGoPlan, ...rest } = pause;
  const plan = endedUp === "sendingBack" ? before : { letGoWhat, letGoPlan };
  const kept = {
    ...(plan.letGoWhat !== undefined ? { letGoWhat: plan.letGoWhat } : null),
    ...(plan.letGoPlan !== undefined ? { letGoPlan: plan.letGoPlan } : null),
  };
  return [put("pauses", { ...rest, ...kept, updatedAt: now })];
}
