/**
 * Which lesson to put forward, and why that one. Today and Learn both ask here.
 *
 * Any lesson can be read at any time. One a day is put forward, and a gap costs nothing: the next
 * one waits where it was. The lesson of the habit they put first comes first and stays until they
 * open it or put it away. What they do counts for more than an order somebody made up: a lesson
 * about something they do already isn't pushed, and any other they leave alone makes way.
 */
import { list, patchMain, profileOf, settingsOf } from "../data";
import { habitInFocus, roadmapOf } from "../roadmap/habits";
import type { RoadmapReason } from "../roadmap/habits";
import { openLetter, safetyOpen } from "../safety";
import { restsFromSorting } from "../sort/places";
import { daysBetween, journalDateFor } from "../time";
import type { Audience, Change, Data, DateKey, HabitKey, Id, Ms, Route } from "../types";
import type { Lesson } from ".";

/**
 * Where a lesson stands. None of these closes it. `open` is the one put forward now, `tomorrow` the
 * next one when a lesson was finished today, `known` one about something they do already, and
 * `later` any other that hasn't been read.
 */
export type LessonStatus = "done" | "inProgress" | "open" | "tomorrow" | "later" | "known";

/** Why a lesson is put forward. The words are in content/learn. */
export type LessonReason =
  /** They stopped partway. */
  | { kind: "started" }
  /** It teaches a habit they said something about. */
  | { kind: "habit"; said: Exclude<RoadmapReason, "next"> }
  /** Their own notes have more than one thing in them that was free, or found. */
  | { kind: "freeThings" }
  /** They said things come in free, or found. */
  | { kind: "comesIn" }
  /** They said nothing that brings it up. */
  | { kind: "next" };

export interface NextLesson<D extends Lesson> {
  day: D;
  status: "open" | "inProgress";
  reason: LessonReason;
}

/** The numbers here are guesses that nobody has tested (P11). */
const LIMITS = {
  /** This many evenings of looking back, and nobody needs to be told how. */
  evenings: 3,
  /** This many things that were free or found, tempting or brought home. */
  freeThings: 2,
  /** On how many days a lesson is put forward without being opened. */
  daysShown: 3,
  /** How long it is left alone after that, when there is no other to put in its place. */
  restDays: 7,
} as const;

/** What nobody has to pay for comes in without a decision, so that lesson can't wait (F4). */
const NO_PRICE: readonly (Route | null)[] = ["free", "found"];

const finished = (data: Data, day: Lesson) => Boolean(data.course[day.id]?.completedAt);
const mineOf = <D extends Lesson>(days: readonly D[], audience: Audience): D[] =>
  days.filter((d) => d.audience === audience).sort((a, b) => a.number - b.number);
const saidFree = (data: Data) => profileOf(data).acquires.some((r) => NO_PRICE.includes(r));

/** Counted once, also when it tempted them first and is in the look-back of that evening. */
function findsFreeThings(data: Data): boolean {
  const things = new Set([
    ...list(data, "pauses").flatMap((p) =>
      !p.practiceTrip && NO_PRICE.includes(p.route) ? p.id : [],
    ),
    ...list(data, "reflections").flatMap((r) =>
      r.cameIn.flatMap((c) => (NO_PRICE.includes(c.route) ? (c.pauseId ?? c.id) : [])),
    ),
  ]);
  return things.size >= LIMITS.freeThings;
}

/** They do what it teaches. It stays open to read, and nothing pushes it. */
const knows = (data: Data, day: Lesson): boolean =>
  day.audience === "me" &&
  day.habit === "reflect" &&
  !finished(data, day) &&
  Object.keys(data.reflections).length >= LIMITS.evenings;

/** The one they stopped in, as long as they haven't finished another since. */
function stoppedIn<D extends Lesson>(data: Data, mine: readonly D[]): D | undefined {
  const since = Math.max(0, ...mine.map((d) => data.course[d.id]?.completedAt ?? 0));
  const at = (d: D) => data.course[d.id]!.updatedAt;
  return mine
    .filter((d) => data.course[d.id] && !finished(data, d) && at(d) > since)
    .sort((a, b) => at(b) - at(a))[0];
}

/* -------------------------------------------------- the ones they leave alone */

/**
 * Put away on Today with an X. For as long as the app remembers that, it has no place in front any
 * more, not even as the lesson of the habit they put first. Written in today/offered.
 */
export const lessonAwayKey = (id: Id) => `lesson:${id}`;
const isPutAway = (data: Data, id: Id) => Boolean(settingsOf(data).onToday?.[lessonAwayKey(id)]);

/** On how many days before today it was put forward since they last opened it. */
function daysLeftAlone(data: Data, id: Id, today: DateKey): number {
  const shown = settingsOf(data).lessonsShown?.[id];
  if (!shown || openedSince(data, id, shown.last)) return 0;
  // Today's showing counts from tomorrow: the page doesn't change under their hands.
  return shown.last === today ? shown.days - 1 : shown.days;
}

const openedSince = (data: Data, id: Id, date: DateKey) => {
  const progress = data.course[id];
  return progress !== undefined && journalDateFor(progress.updatedAt) >= date;
};

/** How many times it has had its three days. The others go first then. */
const turnsHad = (data: Data, id: Id, today: DateKey) =>
  Math.floor(daysLeftAlone(data, id, today) / LIMITS.daysShown) + Number(isPutAway(data, id));

/** Sorting was too much for them today or in the last days, and this one ends in sorting. */
const tooSoon = (data: Data, day: Lesson, today: DateKey) =>
  day.audience === "me" && day.habit === "sort" && restsFromSorting(data, today);

/**
 * It is too soon for it, or it has had its three days and a week isn't over. That matters when no
 * other is left to take its place.
 */
function rests(data: Data, day: Lesson, today: DateKey, first: Lesson | undefined): boolean {
  if (tooSoon(data, day, today)) return true;
  if (day === first) return false;
  const { id } = day;
  const days = daysLeftAlone(data, id, today);
  const last = settingsOf(data).lessonsShown?.[id]?.last ?? today;
  return (
    days > 0 &&
    days % LIMITS.daysShown === 0 &&
    last !== today &&
    daysBetween(last, today) < LIMITS.restDays
  );
}

/**
 * Notes that Today or Learn has put this lesson forward today. Once a day is enough. A supporter
 * has four lessons, which are read in order.
 */
export function noteLessonShown(data: Data, id: Id, now: Ms): Change[] {
  const today = journalDateFor(now);
  const { lessonsShown = {} } = settingsOf(data);
  const before = lessonsShown[id];
  if (profileOf(data).audience !== "me" || before?.last === today) return [];
  const days = before && !openedSince(data, id, before.last) ? before.days + 1 : 1;
  return [
    patchMain(
      data,
      "settings",
      { lessonsShown: { ...lessonsShown, [id]: { days, last: today } } },
      now,
    ),
  ];
}

/* ------------------------------------------------------------- the order, and why */

/**
 * The lesson that comes first and stays: the one about a safe home while there is a letter and
 * something on the safety list is open (E17), and otherwise the one of the habit they put first.
 * Nothing the app thinks of goes before it. It is theirs to open, or to put away.
 */
function firstOf<D extends Lesson>(data: Data, mine: readonly D[], today: DateKey): D | undefined {
  const waits = (habit: HabitKey | null) =>
    mine.find(
      (d) =>
        d.audience === "me" &&
        d.habit !== null &&
        d.habit === habit &&
        !data.course[d.id] &&
        !isPutAway(data, d.id),
    );
  const unsafe =
    openLetter(data) !== null && safetyOpen(data, today).some(({ item }) => item !== "housing");
  return (unsafe ? waits("safe") : undefined) ?? waits(habitInFocus(data));
}

/**
 * The lessons in the order they were finished, then the order to put the rest forward, then what
 * they do already. The rest: the one they stopped in, the one that comes first, lesson 1, the one
 * about bringing less in if things come in free, and then as numbered. One that has had its days
 * goes behind the others, and so does the one about sorting while that is too much.
 */
export function courseOrder<D extends Lesson>(
  data: Data,
  days: readonly D[],
  audience: Audience,
  today: DateKey,
): D[] {
  const mine = mineOf(days, audience);
  const doneAt = (d: D) => data.course[d.id]?.completedAt ?? 0;
  const done = mine
    .filter((d) => finished(data, d))
    .sort((a, b) => doneAt(a) - doneAt(b) || a.number - b.number);

  const stopped = stoppedIn(data, mine);
  const first = firstOf(data, mine, today);
  const free = audience === "me" && (findsFreeThings(data) || saidFree(data));
  const rank = (d: D) => {
    if (d === stopped) return 0;
    if (d === first) return 1;
    if (d.number === 1) return 2;
    return d.habit === "pause" && free ? 3 : 4;
  };
  const turns = (d: D) => (d === first ? 0 : turnsHad(data, d.id, today));
  const later = (d: D) => Number(tooSoon(data, d, today));
  const left = mine.filter((d) => !finished(data, d));
  const ahead = left
    .filter((d) => !knows(data, d))
    .sort(
      (a, b) =>
        later(a) - later(b) || turns(a) - turns(b) || rank(a) - rank(b) || a.number - b.number,
    );
  return [...done, ...ahead, ...left.filter((d) => knows(data, d))];
}

/**
 * The next lesson and why, whichever day that is for. Null when all are read, but for what they do
 * already.
 */
export function nextLesson<D extends Lesson>(
  data: Data,
  days: readonly D[],
  audience: Audience,
  today: DateKey,
): NextLesson<D> | null {
  const day = courseOrder(data, days, audience, today).find(
    (d) => !finished(data, d) && !knows(data, d),
  );
  if (!day) return null;
  const status = data.course[day.id] ? "inProgress" : "open";
  return { day, status, reason: reasonFor(data, day) };
}

function reasonFor(data: Data, day: Lesson): LessonReason {
  if (data.course[day.id]) return { kind: "started" };
  if (day.audience !== "me") return { kind: "next" };
  const said = roadmapOf(data).find((step) => step.habit === day.habit)?.reason ?? "next";
  if (said !== "next") return { kind: "habit", said };
  if (day.habit === "pause" && findsFreeThings(data)) return { kind: "freeThings" };
  if (day.habit === "pause" && saidFree(data)) return { kind: "comesIn" };
  return { kind: "next" };
}

/** The lesson that was finished today, the last one if there were more. */
export function lessonReadOn<D extends Lesson>(
  data: Data,
  days: readonly D[],
  audience: Audience,
  today: DateKey,
): D | undefined {
  const at = (d: D) => data.course[d.id]?.completedAt ?? 0;
  return mineOf(days, audience)
    .filter((d) => at(d) && journalDateFor(at(d)) === today)
    .sort((a, b) => at(b) - at(a))[0];
}

/**
 * The lesson for Today to put forward now. Null when one was finished today, when all of them are
 * read, and while the last ones left are being left alone.
 */
export function currentLesson<D extends Lesson>(
  data: Data,
  days: readonly D[],
  audience: Audience,
  today: DateKey,
): NextLesson<D> | null {
  const next = nextLesson(data, days, audience, today);
  const mine = mineOf(days, audience);
  if (!next || rests(data, next.day, today, firstOf(data, mine, today))) return null;
  // One a day is enough, unless they went on to another by themselves.
  if (lessonReadOn(data, days, audience, today) && stoppedIn(data, mine) !== next.day) return null;
  return next;
}

export function dayStatus(
  data: Data,
  days: readonly Lesson[],
  audience: Audience,
  dayId: Id,
  today: DateKey,
): LessonStatus {
  const progress = data.course[dayId];
  if (progress?.completedAt) return "done";
  const day = days.find((d) => d.id === dayId);
  if (day && knows(data, day)) return "known";
  if (progress) return "inProgress";
  if (nextLesson(data, days, audience, today)?.day.id !== dayId) return "later";
  return lessonReadOn(data, days, audience, today) ? "tomorrow" : "open";
}
