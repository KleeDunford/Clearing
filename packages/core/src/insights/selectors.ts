/**
 * Patterns: what the person's own notes show (S6). Pure selectors. They describe; they never judge,
 * predict or score, and nothing here adds up things let go of.
 *
 * Every minimum below is a guess at what is honest to draw (P11), not a statistic.
 */
import { list } from "../data";
import { isOrdered } from "../reflect/ordered";
import { BELIEFS, helpedMarks } from "../reframes";
import { activeRooms, ratingsOf } from "../rooms";
import { addDays, dayPartFor, weekdayOf } from "../time";
import type {
  Belief,
  Data,
  DateKey,
  DayPart,
  Feeling,
  Id,
  Ms,
  Place,
  Rating10,
  Room,
  RoomUse,
} from "../types";
import { average, standsOut, whenEnough } from "./pattern";
import type { Pattern, PatternCount, PatternUnit } from "./pattern";

const MIN_SESSIONS = 3;
/** Three nights that all say "after midnight" say enough. `standsOut` turns down what isn't clear. */
const MIN_MOMENT_DAYS = 3;
const MIN_DAYS = 5;
const MIN_WEEKS = 3;
/** The first and the latest: two are enough to say what changed. */
const MIN_RATINGS = 2;
/** The latest sorts the sentences are about. */
const SHOWN = 6;
const MOMENT_DAYS = 90;

/* ------------------------------------------------- the guess and what happened */

export interface GuessedSession {
  id: Id;
  journalDate: DateKey;
  area: string;
  guess: Rating10;
  peak: Rating10;
  end: Rating10 | null;
}

/** The sorts they said something about afterwards. One that was too much, and stopped, has nothing. */
const felt = (data: Data) =>
  list(data, "sorts").flatMap((s) => (s.peak === null ? [] : [{ ...s, peak: s.peak }]));

/** Whether these are the last ones, with none between them that is left out. */
const areLast = (some: readonly { id: Id }[], all: readonly { id: Id }[]) =>
  some[0]?.id === all.at(-some.length)?.id;

export interface GuessVsReal {
  /** Oldest first. Every number here is about these sessions, so words and drawing agree. */
  sessions: GuessedSession[];
  /** No later sort is left out because it has no guess. */
  every: boolean;
  easier: number;
  harder: number;
  /** Guess minus the hardest moment. Above zero: easier than expected. */
  averageGap: number;
}

/**
 * The most important chart in the app (F11). The guess is held against the hardest moment, not the
 * end, because that is the fairest test of "how bad will it be".
 */
export function guessVsReal(data: Data): Pattern<GuessVsReal> {
  const sessions = felt(data)
    .flatMap(({ id, journalDate, area, predicted, peak, end }) =>
      predicted === null ? [] : [{ id, journalDate, area, guess: predicted, peak, end }],
    )
    .slice(-SHOWN);
  return whenEnough("sessions", sessions.length, MIN_SESSIONS, () => {
    const gaps = sessions.map((s) => s.guess - s.peak);
    return {
      sessions,
      every: areLast(sessions, felt(data)),
      easier: gaps.filter((g) => g > 0).length,
      harder: gaps.filter((g) => g < 0).length,
      averageGap: average(gaps),
    };
  });
}

export interface EasedSession {
  id: Id;
  peak: Rating10;
  end: Rating10;
}

export interface HowItEased {
  /** Oldest first. */
  sessions: EasedSession[];
  /** No later sort is left out because it has no end. */
  every: boolean;
  eased: number;
  /** Hardest moment minus the end. */
  averageFall: number;
}

/** The hardest moment, and how it was at the end. A guess isn't needed for this. */
export function howItEased(data: Data): Pattern<HowItEased> {
  const sessions = felt(data)
    .flatMap(({ id, peak, end }) => (end === null ? [] : [{ id, peak, end }]))
    .slice(-SHOWN);
  return whenEnough("sessions", sessions.length, MIN_SESSIONS, () => ({
    sessions,
    every: areLast(sessions, felt(data)),
    eased: sessions.filter((s) => s.end < s.peak).length,
    averageFall: average(sessions.map((s) => s.peak - s.end)),
  }));
}

/* ------------------------------------------------------ when things come in */

/** Something tempted the person, or came in. A null is something the note doesn't say. */
interface Moment {
  date: DateKey;
  /** From Pauses alone: a look-back is written later and somewhere else. */
  place: Place | null;
  dayPart: DayPart | null;
  afterMidnight: boolean;
}

/** The night starts at ten. Until five the next morning it is after midnight. */
const isAfterMidnight = (at: Ms) => new Date(at).getHours() < 5;

/**
 * Practice trips are left out: the person chose that time and place, so it says nothing about when
 * temptation comes.
 */
function momentsSince(data: Data, since: DateKey): Moment[] {
  const fromPauses = list(data, "pauses")
    .filter((p) => !p.practiceTrip && p.journalDate >= since)
    .map((p) => ({
      date: p.journalDate,
      place: p.placeSkipped ? null : p.place,
      dayPart: dayPartFor(p.createdAt),
      afterMidnight: isAfterMidnight(p.createdAt),
    }));
  const fromLookBacks = list(data, "reflections")
    .filter((r) => r.id >= since)
    // They can have left something behind that no Pause knows about. The count starts from the Pauses.
    // Something ordered has its Pause, from the moment it tempted them, and doesn't count again.
    .filter(
      (r) => r.cameIn.some((thing) => !isOrdered(data, thing)) || r.urgesRidden > r.pauseIds.length,
    )
    .map((r) => ({ date: r.id, place: null, dayPart: null, afterMidnight: false }));
  return [...fromPauses, ...fromLookBacks];
}

export interface Breakdown<K> {
  /** On how many days each one came up. */
  counts: PatternCount<K>[];
  /** Days that say. */
  known: number;
  top: K | null;
}

export interface WhenItComesIn {
  /** 0 = Sunday. All seven, in order. Waits for three different weeks of notes too. */
  weekday: Pattern<Breakdown<number>>;
  /** All five, in order, and on how many days it was after midnight. */
  dayPart: Pattern<Breakdown<DayPart> & { afterMidnight: number }>;
  /** Most often first, without the ones that never came up. */
  place: Pattern<Breakdown<Place>>;
}

const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6];
const DAY_PARTS: DayPart[] = ["morning", "midday", "afternoon", "evening", "night"];

/** Days with anything written down, whether or not something tempted them. */
function notedSince(data: Data, since: DateKey): DateKey[] {
  const days = [
    ...list(data, "reflections").map((r) => r.id),
    ...[...list(data, "pauses"), ...list(data, "sorts")].map((r) => r.journalDate),
  ];
  return [...new Set(days)].filter((date) => date >= since);
}

/**
 * Somebody who mostly writes on Saturdays has mostly Saturdays in their notes. So a weekday has to
 * come up on a larger part of its own days than the rest of the week does, half as often again.
 * Without quiet days in the notes there is nothing to hold it against, and the count alone decides.
 */
function moreThanItsShare(weekday: number, noted: DateKey[], tempted: Set<DateKey>): boolean {
  if (noted.length - tempted.size < MIN_DAYS) return true;
  const part = (days: DateKey[]) =>
    days.length ? days.filter((date) => tempted.has(date)).length / days.length : 0;
  const its = noted.filter((date) => weekdayOf(date) === weekday);
  const others = noted.filter((date) => weekdayOf(date) !== weekday);
  return part(its) >= 1.5 * part(others);
}

/**
 * The last 90 days, from Pauses and look-backs. Counted in days, not things: ten things at one yard
 * sale are one Saturday, not a pattern. Each part appears when it has enough days of its own.
 */
export function whenItComesIn(data: Data, today: DateKey): WhenItComesIn {
  const since = addDays(today, 1 - MOMENT_DAYS);
  const moments = momentsSince(data, since);

  const tally = <K>(of: (m: Moment) => K | null, keys?: readonly K[]): Breakdown<K> => {
    const days = new Map<K, Set<DateKey>>(keys?.map((key) => [key, new Set()]));
    const known = new Set<DateKey>();
    for (const m of moments) {
      const key = of(m);
      if (key === null) continue;
      days.set(key, (days.get(key) ?? new Set()).add(m.date));
      known.add(m.date);
    }
    const counts = [...days].map(([key, dates]) => ({ key, count: dates.size }));
    if (!keys) counts.sort((a, b) => b.count - a.count);
    return { counts, known: known.size, top: standsOut(counts) };
  };
  const ready = <K, B extends Breakdown<K>>(unit: PatternUnit, part: B) =>
    whenEnough(unit, part.known, MIN_MOMENT_DAYS, () => part);

  const place = tally((m) => m.place);
  const late = new Set(moments.filter((m) => m.afterMidnight).map((m) => m.date));
  const weekday = tally((m) => weekdayOf(m.date), WEEKDAYS);
  const noted = notedSince(data, since);
  const weeks = new Set(noted.map((date) => addDays(date, -weekdayOf(date)))).size;
  const { top } = weekday;
  const fair =
    top !== null && moreThanItsShare(top, noted, new Set(moments.map((m) => m.date))) ? top : null;
  return {
    weekday:
      weekday.known < MIN_MOMENT_DAYS
        ? ready("temptedDays", weekday)
        : whenEnough("weeks", weeks, MIN_WEEKS, () => ({ ...weekday, top: fair })),
    dayPart: ready("pauseDays", {
      ...tally((m) => m.dayPart, DAY_PARTS),
      afterMidnight: late.size,
    }),
    // "Somewhere else" is not one place, so it never stands out.
    place: ready("placeDays", { ...place, top: place.top === "other" ? null : place.top }),
  };
}

export interface PlaceMost {
  place: Place;
  /** On how many days something tempted them there. */
  days: number;
  /** Of how many days that say where. */
  of: number;
}

/**
 * The place that has come up on the most days, with the count, also when it doesn't clearly stand
 * out yet: for a lesson that asks where. Null with too few days, or with two places level.
 */
export function placeMost(data: Data, today: DateKey): PlaceMost | null {
  const { place } = whenItComesIn(data, today);
  if (!place.ready) return null;
  const [first, second] = place.counts;
  if (!first || first.key === "other" || first.count === second?.count) return null;
  return { place: first.key, days: first.count, of: place.known };
}

/* ------------------------------------------------- beliefs, feelings, reframes */

export interface WhatPulls {
  /** Days with at least one belief marked. */
  days: number;
  /** On how many of those days each one came up. */
  counts: PatternCount<Belief>[];
  top: Belief | null;
}

/**
 * Counted in days, not mentions: the evening look-back starts from the day's Pauses and Sort
 * sessions, so the same belief is often stored twice for one moment.
 */
export function whatPulls(data: Data, today: DateKey): Pattern<WhatPulls> {
  const since = addDays(today, 1 - MOMENT_DAYS);
  const byDay = new Map<DateKey, Set<Belief>>();
  const note = (date: DateKey, beliefs: readonly Belief[]) => {
    if (date < since || !beliefs.length) return;
    byDay.set(date, new Set([...(byDay.get(date) ?? []), ...beliefs]));
  };
  for (const r of [...list(data, "pauses"), ...list(data, "sorts")]) note(r.journalDate, r.beliefs);
  for (const r of list(data, "reflections")) note(r.id, r.beliefs);

  return whenEnough("beliefDays", byDay.size, MIN_DAYS, () => {
    const counts = BELIEFS.map((key) => ({
      key,
      count: [...byDay.values()].filter((day) => day.has(key)).length,
    })).sort((a, b) => b.count - a.count);
    return { days: byDay.size, counts, top: standsOut(counts) };
  });
}

export interface HelpfulReframe {
  id: Id;
  times: number;
  lastOn: DateKey;
}

/** Reframes the person marked as having helped, most often first. One mark is already a fact. */
export function whatHelped(data: Data): HelpfulReframe[] {
  const found = new Map<Id, HelpfulReframe>();
  for (const { id, journalDate } of helpedMarks(data)) {
    const before = found.get(id);
    found.set(id, {
      id,
      times: (before?.times ?? 0) + 1,
      lastOn: before && before.lastOn > journalDate ? before.lastOn : journalDate,
    });
  }
  return [...found.values()].sort((a, b) => b.times - a.times || (a.lastOn < b.lastOn ? 1 : -1));
}

export interface FeelingsAround {
  /** Days when something tempted them or came in, with a feeling written down. */
  days: number;
  /** All other days with a feeling written down. */
  otherDays: number;
  /** Both kinds of days are there often enough to hold them against each other. */
  enough: boolean;
  /** Every feeling they wrote, most often first. `other` is the same feeling on the other days. */
  counts: (PatternCount<Feeling> & { other: number })[];
  /** Clearly more common on those days than on the others. Null until both kinds are known. */
  top: Feeling | null;
}

const MIN_FELT = 4;
/** About ten feelings are compared at once, so it asks for more than chance gives any one of them. */
const APART = 2.3;

/** How far apart two shares are, held against how far chance would push them. */
function apart(n: number, of: number, other: number, otherOf: number): number {
  const all = (n + other) / (of + otherOf);
  const loose = Math.sqrt(all * (1 - all) * (1 / of + 1 / otherOf));
  return loose === 0 ? 0 : (n / of - other / otherOf) / loose;
}

/**
 * Someone who is tired every day is not "tired when things come in", so each feeling is held up
 * against the days when nothing did. The feelings happened on the same day, and that is all we know.
 */
export function feelingsAround(data: Data, today: DateKey): Pattern<FeelingsAround> {
  const since = addDays(today, 1 - MOMENT_DAYS);
  const momentDays = new Set(momentsSince(data, since).map((m) => m.date));
  const byDay = new Map<DateKey, Set<Feeling>>();
  const note = (date: DateKey, feelings: readonly Feeling[]) => {
    if (date < since || !feelings.length) return;
    byDay.set(date, new Set([...(byDay.get(date) ?? []), ...feelings]));
  };
  for (const r of list(data, "reflections")) note(r.id, r.feelings);
  for (const p of list(data, "pauses")) note(p.journalDate, p.feeling ? [p.feeling] : []);

  const those = [...byDay].filter(([date]) => momentDays.has(date)).map(([, f]) => f);
  const others = [...byDay].filter(([date]) => !momentDays.has(date)).map(([, f]) => f);
  return whenEnough("feelingDays", those.length, MIN_DAYS, () => {
    const on = (days: Set<Feeling>[], key: Feeling) => days.filter((f) => f.has(key)).length;
    const counts = [...new Set([...those, ...others].flatMap((f) => [...f]))]
      .map((key) => ({ key, count: on(those, key), other: on(others, key) }))
      .sort((a, b) => b.count - a.count);
    const enough = others.length >= MIN_DAYS;
    const top = !enough
      ? undefined
      : counts
          .map((c) => ({ ...c, apart: apart(c.count, those.length, c.other, others.length) }))
          .filter((c) => c.count >= MIN_FELT && c.apart >= APART)
          .sort((a, b) => b.apart - a.apart)[0];
    return { days: those.length, otherDays: others.length, enough, counts, top: top?.key ?? null };
  });
}

/* ----------------------------------------------------------------------- rooms */

export interface RoomLine {
  room: Room;
  /** The latest rating, which can be shown from the first one on. */
  latest: RoomUse | null;
  line: Pattern<{ points: { journalDate: DateKey; use: RoomUse }[]; from: RoomUse; to: RoomUse }>;
}

/** One line per room, in the person's own order. Rooms are never compared with each other. */
export function roomsOverTime(data: Data): RoomLine[] {
  return activeRooms(data).map((room) => {
    const points = ratingsOf(data, room.id).map(({ journalDate, use }) => ({ journalDate, use }));
    const first = points[0];
    const last = points[points.length - 1];
    return {
      room,
      latest: last?.use ?? null,
      line: whenEnough("ratings", points.length, MIN_RATINGS, () => ({
        points,
        from: first!.use,
        to: last!.use,
      })),
    };
  });
}
