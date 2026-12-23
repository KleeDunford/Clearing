/**
 * What Today shows: one main action, a few quieter ones, and the always-there help. It looks at
 * the time of day and at what is waiting. When there is nothing to do it says so, and that is a
 * finished day, not an empty one (P2, P3).
 */
import { checkInDueOn } from "../check-in";
import { currentLesson } from "../course";
import type { Lesson } from "../course";
import {
  applyChanges,
  draftOf,
  list,
  patchMain,
  profileOf,
  put,
  safetyOf,
  settingsOf,
} from "../data";
import { dueMaybeBoxes } from "../maybe";
import { onrampStarted, openSafetyProblems, practiceDates } from "../roadmap";
import { roomInFocus, roomToRate } from "../rooms";
import {
  addDays,
  DAY_CUTOFF_HOUR,
  dayNumber,
  dayPartFor,
  daysBetween,
  journalDateFor,
} from "../time";
import type {
  Change,
  Data,
  DateKey,
  DayPart,
  HabitKey,
  Id,
  Ms,
  Room,
  SortSession,
  WayOut,
} from "../types";

export type TodayAction =
  | { kind: "welcome"; route: "/welcome"; started: boolean }
  | { kind: "lesson"; route: string; dayId: Id; started: boolean }
  /** `started`: some of it is written and not saved yet. */
  | { kind: "lookBack"; route: string; date: DateKey; started?: boolean }
  /** Yesterday can still be written until tonight's turnover. */
  | { kind: "yesterday"; route: string; date: DateKey; started: boolean }
  /** Things they said they would decide on later, and the day has come. */
  | { kind: "waiting"; route: string; count: number; item: string | null }
  | { kind: "maybe"; route: string; count: number; item: string | null }
  /** A let-go pile that was to leave by today. No screen of its own: see `answerLetGo`. */
  | { kind: "letGo"; route: null; sortId: Id; way: WayOut; item: string | null }
  | { kind: "step"; route: string; habit: Exclude<HabitKey, "reflect"> }
  | { kind: "checkIn"; route: "/check-in" }
  | { kind: "rest"; route: null; until: "evening" | "tomorrow" };

/** The one-line tone under the greeting. */
export type TodayMood = "first" | "day" | "evening" | "again" | "quiet" | "done";

/** "Something is tempting me", "sort a small area", "stuck on one thing" (P6). */
export const HELP_NOW = [
  { kind: "tempted", route: "/pause" },
  { kind: "sort", route: "/sort" },
  { kind: "stuck", route: "/reframes" },
] as const;

export interface TodayPlan {
  dayPart: DayPart;
  mood: TodayMood;
  primary: TodayAction;
  /**
   * At most three, in order of use. Until the first lesson and look-back it holds only what they
   * put off themselves and is due now, and once the evening is done it is empty.
   */
  more: TodayAction[];
  helpNow: readonly (typeof HELP_NOW)[number][];
}

const EVENING = "18:00";
/** A guess: how long without a note before the greeting starts fresh. */
const AWAY_DAYS = 5;
/** Something due leads the screen on its day and the next. After that it waits quietly. */
const LEAD_DAYS = 1;

export function todayPlan(data: Data, now: Ms, days: readonly Lesson[]): TodayPlan {
  const profile = profileOf(data);
  const today = journalDateFor(now);
  const dayPart = dayPartFor(now);
  const plan = (mood: TodayMood, primary: TodayAction, more: TodayAction[] = []): TodayPlan => ({
    dayPart,
    mood,
    primary,
    more,
    helpNow: profile.audience === "me" ? HELP_NOW : [],
  });
  const rest = (until: "evening" | "tomorrow"): TodayAction => ({
    kind: "rest",
    route: null,
    until,
  });

  // No roadmap yet also means someone who came as a supporter and has switched since.
  if (!profile.onrampDoneAt || (profile.audience === "me" && !profile.roadmap.length))
    return plan("first", { kind: "welcome", route: "/welcome", started: onrampStarted(data) });

  const next = currentLesson(data, days, profile.audience, today);
  const lesson: TodayAction[] = next
    ? [
        {
          kind: "lesson",
          route: `/course/${next.day.id}`,
          dayId: next.day.id,
          started: next.status === "inProgress",
        },
      ]
    : [];
  if (profile.audience === "supporter")
    return lesson[0] ? plan("day", lesson[0]) : plan("quiet", rest("tomorrow"));

  const lookBack: TodayAction = {
    kind: "lookBack",
    route: `/reflect/${today}`,
    date: today,
    started: startedOn(data, today),
  };
  const lookedBack = Boolean(data.reflections[today]);

  const due = dueActions(data, today);
  const evening = isEvening(data, now);
  const actions = (list: Due[]) => list.map((d) => d.action);
  // Words they left behind come before anything new: their page is open until tonight.
  const lastNight = yesterday(data, today);
  const unfinished = lastNight.filter((a) => a.kind === "yesterday" && a.started);

  // The first day: the first lesson, then the look-back it teaches, then nothing. Something they
  // put off is still mentioned when its day comes, under the one thing to do.
  const started = journalDateFor(profile.onrampDoneAt);
  const taught = days.some((d) => d.audience === "me" && data.course[d.id]?.completedAt);
  const everLookedBack = Object.keys(data.reflections).length > 0;
  if (started === today || (!taught && !everLookedBack)) {
    if (!taught && lesson[0]) return plan("first", lesson[0], [...unfinished, ...actions(due)]);
    return lookedBack
      ? plan("done", rest("tomorrow"), evening ? [] : actions(due))
      : plan("first", lookBack, actions(due));
  }

  const check = checkIn(data, today);
  const fresh = (d: Due) => daysBetween(d.since, today) <= LEAD_DAYS;
  const lead = actions(due.filter(fresh));
  const waiting = actions([...due, ...check].filter((d) => !fresh(d)));

  if (evening)
    return lookedBack
      ? plan("done", rest("tomorrow"), unfinished)
      : plan("evening", lookBack, [...lastNight, ...lead, ...lesson, ...waiting].slice(0, 2));

  const open = [
    ...unfinished,
    ...lead,
    ...lesson,
    ...habitStep(data, today),
    ...actions(check.filter(fresh)),
  ];
  if (lookedBack) return plan("done", rest("tomorrow"), [...open, ...waiting].slice(0, 3));

  const [first, ...others] = open;
  const quieter = [...(unfinished.length ? [] : lastNight), ...others, ...waiting].slice(0, 2);
  const lastUsed = [...datesUsed(data)].sort().at(-1) ?? today;
  const away = daysBetween(lastUsed, today) >= AWAY_DAYS;
  const mood = away ? "again" : first ? "day" : "quiet";
  return plan(mood, first ?? rest("evening"), [...quieter, lookBack]);
}

/** Evening starts at six, or at their reminder if that is an earlier afternoon time. */
export function isEvening(data: Data, now: Ms): boolean {
  const { reminder } = settingsOf(data);
  const starts =
    reminder.on && reminder.time >= "12:00" && reminder.time < EVENING ? reminder.time : EVENING;
  const d = new Date(now);
  const clock = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  return clock >= starts || d.getHours() < DAY_CUTOFF_HOUR;
}

/** "Has your let-go pile left?" They can still keep it, and then nobody asks again. */
export function answerLetGo(
  data: Data,
  sortId: Id,
  answer: "left" | "tomorrow" | "kept",
  now: Ms,
): Change[] {
  const sort = data.sorts[sortId];
  if (!sort?.letGoPlan) return [];
  const letGoPlan = {
    left: { ...sort.letGoPlan, done: true },
    tomorrow: { ...sort.letGoPlan, when: addDays(journalDateFor(now), 1) },
    kept: null,
  }[answer];
  return [put("sorts", { ...sort, letGoPlan, updatedAt: now })];
}

/** Takes the last answer back. `before` is the plan as it was; whatever else has changed since stays. */
export function undoLetGo(
  data: Data,
  sortId: Id,
  before: SortSession["letGoPlan"],
  now: Ms,
): Change[] {
  const sort = data.sorts[sortId];
  return sort ? [put("sorts", { ...sort, letGoPlan: before, updatedAt: now })] : [];
}

/** A guess: how long after any gentle question on Today before it asks about a room. */
const ROOM_ASK_DAYS = 7;

/**
 * The room to ask about at the foot of Today: the one the Rooms page is asking about, and only when
 * nothing else was asked in the last week. So it never comes with another question, and "not now"
 * holds until next week.
 */
export function roomToAskAbout(data: Data, today: DateKey): Room | null {
  const { askedOn } = settingsOf(data);
  if (askedOn && daysBetween(askedOn, today) < ROOM_ASK_DAYS) return null;
  return roomToRate(data, today);
}

/** What an answer to a gentle question changes, and the day of it, so nothing else is asked today. */
export function withAskedOn(data: Data, changes: readonly Change[], now: Ms): Change[] {
  const after = applyChanges(data, changes);
  return [...changes, patchMain(after, "settings", { askedOn: journalDateFor(now) }, now)];
}

/** An action with the day it came due. */
interface Due {
  since: DateKey;
  action: TodayAction;
}

function dueActions(data: Data, today: DateKey): Due[] {
  // In a shared home, names can stay off the first screen anyone sees.
  const name = (text: string) => (settingsOf(data).discreet ? null : text.trim() || null);
  const due: Due[] = [];

  const waits = list(data, "pauses")
    .flatMap((p) =>
      p.outcome === "waiting" && !p.waitResult && p.waitUntil && p.waitUntil <= today
        ? [{ item: p.item, since: p.waitUntil }]
        : [],
    )
    .sort(latestFirst);
  if (waits[0])
    due.push({
      since: waits[0].since,
      action: {
        kind: "waiting",
        route: "/pause/waiting",
        count: waits.length,
        item: waits.length === 1 ? name(waits[0].item) : null,
      },
    });

  const boxes = dueMaybeBoxes(data, today)
    .map((b) => ({ id: b.id, label: b.label, since: b.revisitOn }))
    .sort(latestFirst);
  if (boxes[0])
    due.push({
      since: boxes[0].since,
      action: {
        kind: "maybe",
        route: boxes.length === 1 ? `/maybe/${boxes[0].id}` : "/maybe",
        count: boxes.length,
        item: boxes.length === 1 ? name(boxes[0].label) : null,
      },
    });

  const pile = list(data, "sorts")
    .flatMap((s) =>
      s.letGoPlan && !s.letGoPlan.done && s.letGoPlan.when <= today
        ? [{ id: s.id, area: s.area, way: s.letGoPlan.way, since: s.letGoPlan.when }]
        : [],
    )
    .sort(latestFirst)[0];
  if (pile)
    due.push({
      since: pile.since,
      action: {
        kind: "letGo",
        route: null,
        sortId: pile.id,
        way: pile.way,
        item: name(pile.area),
      },
    });
  return due;
}

const latestFirst = (a: { since: DateKey }, b: { since: DateKey }) =>
  a.since === b.since ? 0 : a.since < b.since ? 1 : -1;

/**
 * One small step for the habit in focus: the first on the roadmap that hasn't settled, with a day
 * off after each day of practice. The evening look-back has no daytime step: the evening is it.
 */
function habitStep(data: Data, today: DateKey): TodayAction[] {
  const profile = profileOf(data);
  const habit = profile.roadmap.find((h) => !profile.settled?.includes(h));
  if (!habit || habit === "reflect") return [];
  const practised = practiceDates(data, habit);
  if (practised.has(today) || practised.has(addDays(today, -1))) return [];
  if (habit === "safe") {
    const checked = Object.keys(safetyOf(data).answers).length > 0;
    if (checked && !openSafetyProblems(data).length) return [];
  }
  const room = roomInFocus(data);
  const route = {
    pause: "/pause",
    sort: "/sort",
    place: room ? `/room/${room.id}` : "/rooms",
    safe: "/safety",
  }[habit];
  return [{ kind: "step", route, habit }];
}

function checkIn(data: Data, today: DateKey): Due[] {
  const since = checkInDueOn(data);
  return since && since <= today
    ? [{ since, action: { kind: "checkIn", route: "/check-in" } }]
    : [];
}

/**
 * Offered to someone who was here in the last two days, so a gap is never pointed out. One they had
 * started is always offered.
 */
function yesterday(data: Data, today: DateKey): TodayAction[] {
  const date = addDays(today, -1);
  const used = datesUsed(data);
  const started = startedOn(data, date);
  return !data.reflections[date] && (started || used.has(date) || used.has(addDays(date, -1)))
    ? [{ kind: "yesterday", route: `/reflect/${date}`, date, started }]
    : [];
}

/** Whether a look-back for this day was begun and left (see reflect/unfinished). */
const startedOn = (data: Data, date: DateKey) =>
  !!draftOf<Record<DateKey, unknown>>(data, "lookBack")?.[date];

function datesUsed(data: Data): Set<DateKey> {
  return new Set([
    ...Object.keys(data.reflections),
    ...practiceDates(data, "pause"),
    ...practiceDates(data, "sort"),
    ...list(data, "course").map((c) => journalDateFor(c.updatedAt)),
    journalDateFor(profileOf(data).onrampDoneAt ?? 0),
  ]);
}

/** Picks one of several lines by date, so words change daily and never repeat two days running. */
export function lineFor<T>(lines: readonly [T, ...T[]], date: DateKey): T {
  const n = lines.length;
  return lines[((dayNumber(date) % n) + n) % n] ?? lines[0];
}
