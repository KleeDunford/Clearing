/**
 * Patterns: what the person's own notes show (S6). Pure selectors. They describe; they never judge,
 * predict or score, and nothing here adds up things let go of.
 *
 * Every minimum below is a guess at what is honest to draw (P11), not a statistic.
 */
import { list } from "../data";
import { activeRooms, ratingsOf } from "../rooms";
import { addDays, dayPartFor, weekdayOf } from "../time";
import type {
  Belief,
  Data,
  DateKey,
  DayPart,
  Feeling,
  Id,
  Place,
  Rating10,
  Room,
  RoomUse,
  Route,
} from "../types";
import { average, standsOut, whenEnough } from "./pattern";
import type { Pattern, PatternCount } from "./pattern";

const MIN_SESSIONS = 3;
const MIN_MOMENTS = 8;
const MIN_DAYS = 5;
const MIN_WEEKS = 3;
const MIN_RATINGS = 3;
/** The latest sessions and weeks a chart shows, so it fits a phone and stays about now. */
const SHOWN = 12;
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

export interface GuessVsReal {
  /** Oldest first. Every number here is about these sessions, so words and chart agree. */
  sessions: GuessedSession[];
  easier: number;
  same: number;
  harder: number;
  /** Guess minus the hardest moment. Above zero: easier than expected. */
  averageGap: number;
  /** Hardest moment minus the end. Null until enough sessions have an end rating. */
  averageFall: number | null;
}

/**
 * The most important chart in the app (F11). The guess is held against the hardest moment, not the
 * end, because that is the fairest test of "how bad will it be".
 */
export function guessVsReal(data: Data): Pattern<GuessVsReal> {
  const sessions = list(data, "sorts")
    .flatMap(({ id, journalDate, area, predicted, peak, end }) =>
      peak === null ? [] : [{ id, journalDate, area, guess: predicted, peak, end }],
    )
    .slice(-SHOWN);
  return whenEnough("sessions", sessions.length, MIN_SESSIONS, () => {
    const gaps = sessions.map((s) => s.guess - s.peak);
    const falls = sessions.flatMap((s) => (s.end === null ? [] : [s.peak - s.end]));
    return {
      sessions,
      easier: gaps.filter((g) => g > 0).length,
      same: gaps.filter((g) => g === 0).length,
      harder: gaps.filter((g) => g < 0).length,
      averageGap: average(gaps),
      averageFall: falls.length < MIN_SESSIONS ? null : average(falls),
    };
  });
}

/* ------------------------------------------------------ when things come in */

/** One time something tempted the person, or came in without a Pause. */
interface Moment {
  date: DateKey;
  route: Route;
  /** Known only from a Pause, if they said. A look-back is written later and somewhere else. */
  place: Place | null;
  dayPart: DayPart | null;
}

/**
 * A thing that was paused on and also written in the look-back is one moment. Practice trips are
 * left out: the person chose that time and place, so it says nothing about when temptation comes.
 */
function momentsSince(data: Data, since: DateKey): Moment[] {
  const fromPauses = list(data, "pauses")
    .filter((p) => !p.practiceTrip && p.journalDate >= since)
    .map((p) => ({
      date: p.journalDate,
      route: p.route,
      place: p.placeSkipped ? null : p.place,
      dayPart: dayPartFor(p.createdAt),
    }));
  const fromLookBacks = list(data, "reflections")
    .filter((r) => r.id >= since)
    .flatMap((r) =>
      r.cameIn
        .filter((thing) => {
          const pause = thing.pauseId ? data.pauses[thing.pauseId] : undefined;
          return !pause || pause.practiceTrip;
        })
        .map((thing) => ({ date: r.id, route: thing.route, place: null, dayPart: null })),
    );
  return [...fromPauses, ...fromLookBacks];
}

export interface Breakdown<K> {
  counts: PatternCount<K>[];
  known: number;
  /** Moments that don't say. Shown beside the chart, never guessed at. */
  missing: number;
  top: K | null;
}

export interface WhenItComesIn {
  /** 0 = Sunday. All seven, in order. */
  weekday: Pattern<Breakdown<number>>;
  /** All five, in order. */
  dayPart: Pattern<Breakdown<DayPart>>;
  /** Most often first, without the ones that never came up. */
  place: Pattern<Breakdown<Place>>;
  route: Pattern<Breakdown<Route>>;
}

const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6];
const DAY_PARTS: DayPart[] = ["morning", "midday", "afternoon", "evening", "night"];

/** The last 90 days, from Pauses and look-backs. Each part appears when it has enough of its own. */
export function whenItComesIn(data: Data, today: DateKey): WhenItComesIn {
  const all = momentsSince(data, addDays(today, 1 - MOMENT_DAYS));

  const tally = <K>(of: (m: Moment) => K | null, keys?: readonly K[]): Breakdown<K> => {
    const known = all.map(of).filter((k): k is K => k !== null);
    const counts = (keys ?? [...new Set(known)]).map((key) => ({
      key,
      count: known.filter((k) => k === key).length,
    }));
    if (!keys) counts.sort((a, b) => b.count - a.count);
    return {
      counts,
      known: known.length,
      missing: all.length - known.length,
      top: standsOut(counts),
    };
  };
  const weekday = tally((m) => weekdayOf(m.date), WEEKDAYS);
  const dayPart = tally((m) => m.dayPart, DAY_PARTS);
  const place = tally((m) => m.place);
  const route = tally<Route>((m) => m.route);
  const weeks = new Set(all.map((m) => weekStart(m.date))).size;

  return {
    // Eight things in one busy week say nothing about Tuesdays, so weekdays also need three weeks.
    weekday:
      weekday.known >= MIN_MOMENTS
        ? whenEnough("weeks", weeks, MIN_WEEKS, () => weekday)
        : whenEnough("moments", weekday.known, MIN_MOMENTS, () => weekday),
    dayPart: whenEnough("pauses", dayPart.known, MIN_MOMENTS, () => dayPart),
    place: whenEnough("pauses", place.known, MIN_MOMENTS, () => place),
    route: whenEnough("moments", route.known, MIN_MOMENTS, () => route),
  };
}

/* ------------------------------------------------- beliefs, feelings, reframes */

const BELIEFS: Belief[] = ["emotional", "memory", "control", "responsibility"];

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
export function whatPulls(data: Data, today: DateKey, days: 30 | 90): Pattern<WhatPulls> {
  const since = addDays(today, 1 - days);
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
  for (const { reframeHelped: id, journalDate } of [
    ...list(data, "pauses"),
    ...list(data, "sorts"),
  ]) {
    if (!id) continue;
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
  /** Most often first. `other` is the same feeling on the other days. */
  counts: (PatternCount<Feeling> & { other: number })[];
  /** Clearly more common on those days than on the others. Null until both kinds are known. */
  top: Feeling | null;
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
    const counts = [...new Set(those.flatMap((f) => [...f]))]
      .map((key) => ({ key, count: on(those, key), other: on(others, key) }))
      .sort((a, b) => b.count - a.count);
    const share = (c: (typeof counts)[number]) => c.count / those.length;
    const otherShare = (c: (typeof counts)[number]) => c.other / others.length;
    const top =
      others.length < MIN_DAYS
        ? undefined
        : counts
            .filter((c) => c.count >= 3 && share(c) >= otherShare(c) * 1.5)
            .sort((a, b) => share(b) - otherShare(b) - (share(a) - otherShare(a)))[0];
    return { days: those.length, otherDays: others.length, counts, top: top?.key ?? null };
  });
}

/* ------------------------------------------------------------- rooms, practice */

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

/** The Sunday that starts a date's week. */
export function weekStart(date: DateKey): DateKey {
  return addDays(date, -weekdayOf(date));
}

export interface PracticeWeek {
  start: DateKey;
  lookBacks: number;
  /** Pauses and Sort sessions, whatever came of them. */
  practice: number;
}

/**
 * Weeks with some practice in them. A week without any is not returned, so no screen can show a
 * gap, a streak or a missed day (I3).
 */
export function practiceOverTime(data: Data): Pattern<{ weeks: PracticeWeek[]; total: number }> {
  const byWeek = new Map<DateKey, PracticeWeek>();
  const add = (date: DateKey, what: "lookBacks" | "practice") => {
    const start = weekStart(date);
    const week = byWeek.get(start) ?? { start, lookBacks: 0, practice: 0 };
    byWeek.set(start, { ...week, [what]: week[what] + 1 });
  };
  for (const r of list(data, "reflections")) add(r.id, "lookBacks");
  for (const r of [...list(data, "pauses"), ...list(data, "sorts")]) add(r.journalDate, "practice");
  return whenEnough("weeks", byWeek.size, MIN_WEEKS, () => ({
    weeks: [...byWeek.values()].sort((a, b) => (a.start < b.start ? -1 : 1)).slice(-SHOWN),
    total: byWeek.size,
  }));
}
