/**
 * What Today shows: one thing that leads, a few quiet rows, and help for this minute. It looks at
 * the time of day and at what is waiting. When there is nothing to do it says so, and that is a
 * finished day, not an empty one (P2, P3).
 *
 * The rows come in one order: the safety step while there is one, what they left half-done, what is
 * due, a short question, and then what else there is. There are never more than three.
 */
import { checkInDueOn } from "../check-in";
import { currentLesson } from "../course";
import type { Lesson, LessonReason } from "../course";
import { applyChanges, list, patchMain, profileOf, put, settingsOf } from "../data";
import { dueMaybeBoxes } from "../maybe";
import { closingFor, unfinishedDay } from "../reflect";
import { laterQuestions, onrampStarted, practiceDates } from "../roadmap";
import { roomToRate } from "../rooms";
import { safetyForToday } from "../safety";
import { addDays, DAY_CUTOFF_HOUR, dayPartFor, daysBetween, journalDateFor } from "../time";
import type {
  Change,
  Data,
  DateKey,
  DayPart,
  Id,
  LaterQuestions,
  Ms,
  Room,
  SafetyItem,
  SortSession,
  WayOut,
} from "../types";
import { nameFor, placeLeft, withoutASpot } from "./half-done";
import type { PlaceLeft } from "./half-done";
import { theirNext } from "./theirs";
import type { TheirAction } from "./theirs";

export { sayWhereItIs, unsayWhereItIs } from "./half-done";
export { lineFor } from "./lines";

export type TodayAction =
  | { kind: "welcome"; route: "/welcome"; started: boolean }
  /** Something unsafe at home, until it is fixed. It is answered in place, or on its own page. */
  | { kind: "safety"; route: string; item: SafetyItem }
  | { kind: "lesson"; route: string; dayId: Id; started: boolean; reason: LessonReason }
  /** `started`: some of it is written and not saved yet. */
  | { kind: "lookBack"; route: string; date: DateKey; started?: boolean }
  /** Yesterday can still be written until tonight's turnover. */
  | { kind: "yesterday"; route: string; date: DateKey; started?: boolean }
  /** A spot they were sorting, with more to do. */
  | ({ kind: "place" } & PlaceLeft)
  /** Things they said they would decide on later, and the day has come. */
  | { kind: "waiting"; route: string; count: number; item: string | null }
  | { kind: "maybe"; route: string; count: number; item: string | null }
  /** A let-go pile that was to leave by today. No screen of its own: see `answerLetGo`. */
  | { kind: "letGo"; route: null; sortId: Id; way: WayOut; item: string | null }
  /** It came home a week ago with no spot for it. No screen of its own: see `sayWhereItIs`. */
  | { kind: "endedUp"; route: null; pauseId: Id; item: string | null }
  /** A few short questions. `setup` is the welcome they stopped half-way. */
  | { kind: "questions"; route: string; which: LaterQuestions | "setup" }
  | TheirAction
  | { kind: "checkIn"; route: "/check-in" }
  | { kind: "rest"; route: null; until: "evening" | "tomorrow" };

/** The one-line tone under the greeting. */
export type TodayMood = "first" | "day" | "evening" | "again" | "quiet" | "done" | "hard";

/** "Something is tempting me", "sort a small area", "stuck on one thing" (P6). */
export const HELP_NOW = [
  { kind: "tempted", route: "/pause" },
  { kind: "sort", route: "/sort" },
  { kind: "stuck", route: "/reframes" },
  { kind: "talk", route: "/help?need=talk" },
] as const;
type HelpNow = (typeof HELP_NOW)[number];
/** On a hard day there is nothing to start, and someone to talk to. */
const ON_A_HARD_DAY: readonly HelpNow["kind"][] = ["tempted", "talk"];
const ON_ANY_DAY: readonly HelpNow["kind"][] = ["tempted", "sort", "stuck"];

export interface TodayPlan {
  dayPart: DayPart;
  mood: TodayMood;
  primary: TodayAction;
  /** At most three, in order of use. On a hard day at most the look-back. */
  more: TodayAction[];
  helpNow: readonly HelpNow[];
}

const EVENING = "18:00";
/** The numbers here are guesses that nobody has tested (P11). */
const LIMITS = {
  /** How long without a note before the greeting starts fresh. */
  awayDays: 5,
  /** Something due leads the screen on its day and the next. After that it waits quietly. */
  leadDays: 1,
  rows: 3,
  /** How long Today holds out the rest of a welcome they stopped. */
  setupDays: 3,
  /** A sort that ended this uncomfortable makes a hard day. */
  hardAt: 7,
} as const;

export function todayPlan(data: Data, now: Ms, days: readonly Lesson[]): TodayPlan {
  const profile = profileOf(data);
  const today = journalDateFor(now);
  const mine = profile.audience === "me";
  const plan = (mood: TodayMood, primary: TodayAction, rows: TodayAction[] = []): TodayPlan => {
    const more = rows.slice(0, LIMITS.rows);
    const kinds = mood === "hard" ? ON_A_HARD_DAY : ON_ANY_DAY;
    // One door to a place: an open sort is on its own row, by name.
    const sorting = more.some((a) => a.kind === "place" && a.open);
    return {
      dayPart: dayPartFor(now),
      mood,
      primary,
      more,
      helpNow: mine
        ? HELP_NOW.filter(({ kind }) => kinds.includes(kind) && !(sorting && kind === "sort"))
        : [],
    };
  };
  const rest = (until: "evening" | "tomorrow"): TodayAction => ({
    kind: "rest",
    route: null,
    until,
  });

  // No roadmap yet also means someone who came as a supporter and has switched since.
  if (!profile.onrampDoneAt || (mine && !profile.roadmap.length))
    return plan("first", { kind: "welcome", route: "/welcome", started: onrampStarted(data) });

  const next = currentLesson(data, days, profile.audience, today);
  const lesson: TodayAction[] = next
    ? [
        {
          kind: "lesson",
          route: `/course/${next.day.id}`,
          dayId: next.day.id,
          started: next.status === "inProgress",
          reason: next.reason,
        },
      ]
    : [];
  if (!mine) return lesson[0] ? plan("day", lesson[0]) : plan("quiet", rest("tomorrow"));

  const evening = isEvening(data, now);
  const lookedBack = Boolean(data.reflections[today]);
  const lookBack: TodayAction = {
    kind: "lookBack",
    route: `/reflect/${today}`,
    date: today,
    started: !lookedBack && begun(data, today),
  };
  if (hardDay(data, today))
    return lookedBack
      ? plan("hard", rest("tomorrow"))
      : plan("hard", rest(evening ? "tomorrow" : "evening"), [lookBack]);

  const item = safetyForToday(data, today);
  const safety: TodayAction[] = item
    ? [{ kind: "safety", route: `/safety?item=${item}`, item }]
    : [];
  const due = dueActions(data, today);
  const isFresh = (d: Due) => daysBetween(d.since, today) <= LIMITS.leadDays;
  const actions = (list: Due[]) => list.map((d) => d.action);
  const ask = questions(data, today);

  const learned = days.filter((d) => d.audience === "me" && data.course[d.id]?.completedAt);
  const firstDay = journalDateFor(profile.onrampDoneAt) === today;
  if (firstDay) {
    const quiet = [...actions(due), ...ask];
    if (lookedBack) return plan("done", rest("tomorrow"), evening ? safety : [...safety, ...quiet]);
    const first = safety[0] ?? (learned.length ? undefined : lesson[0]);
    if (first) return plan("first", first, quiet);
    return evening
      ? plan("first", lookBack, quiet)
      : plan("quiet", rest("evening"), [...quiet, lookBack]);
  }

  const lastNight = yesterday(data, today);
  const left = [...lastNight, ...placeAction(data, today)];
  const check = checkIn(data, today);
  const waiting = actions([...due, ...check].filter((d) => !isFresh(d)));

  // Until the first lesson or look-back, the first lesson is the one thing to do.
  if (!learned.length && !Object.keys(data.reflections).length && lesson[0])
    return plan("first", lesson[0], [
      ...safety,
      ...(evening ? [lookBack] : []),
      ...left,
      ...actions(due),
      ...ask,
    ]);

  const fresh = actions(due.filter(isFresh));
  if (evening)
    return lookedBack
      ? plan("done", rest("tomorrow"), [...safety, ...lastNight])
      : plan("evening", lookBack, [
          ...safety,
          ...left,
          ...fresh,
          ...ask,
          ...lesson,
          ...actions(check.filter(isFresh)),
          ...waiting,
        ]);

  // The lessons lead while there are any. One a day is plenty, so nothing takes its place then.
  const allRead = learned.length === days.filter((d) => d.audience === "me").length;
  const readToday = learned.some((d) => journalDateFor(data.course[d.id]!.completedAt!) === today);
  const theirs = allRead && !readToday ? theirNext(data, today) : null;
  const open = [
    ...fresh,
    ...lesson,
    ...actions(check.filter(isFresh)),
    ...(theirs ? [theirs] : []),
  ];
  if (lookedBack)
    return plan("done", rest("tomorrow"), [...safety, ...left, ...ask, ...open, ...waiting]);

  // Words they left behind come before anything new: their page is open until tonight. With nothing
  // else to lead, the safety step does.
  const unfinished = lastNight.filter((a) => a.kind === "yesterday" && a.started);
  const [first = safety[0], ...others] = [...unfinished, ...open];
  const half = lookBack.started ? [lookBack] : [];
  const rows = [
    ...safety,
    ...half,
    ...left,
    ...others.filter((a) => fresh.includes(a)),
    ...ask,
    ...others.filter((a) => !fresh.includes(a)),
    ...waiting,
    ...(lookBack.started ? [] : [lookBack]),
  ].filter((a) => a !== first);
  const lastUsed = [...datesUsed(data)].sort().at(-1) ?? today;
  const away = daysBetween(lastUsed, today) >= LIMITS.awayDays;
  return plan(away ? "again" : first ? "day" : "quiet", first ?? rest("evening"), rows);
}

/** They said today was hard, or a sort ended hard. Then nothing asks for anything. */
function hardDay(data: Data, today: DateKey): boolean {
  const written = data.reflections[today];
  if (written) return closingFor(written) === "hard";
  return list(data, "sorts").some(
    (s) => s.journalDate === today && !s.firstTry && (s.end ?? 0) >= LIMITS.hardAt,
  );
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

/** The evening reminder is offered once, after a first look-back. It is always in Settings. */
export function reminderToOffer(data: Data): boolean {
  const { reminder, reminderOffered } = settingsOf(data);
  return !reminder.on && !reminderOffered && Object.keys(data.reflections).length > 0;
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
  const name = (text: string) => nameFor(data, text);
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

  const homeless = withoutASpot(data, today);
  // It has waited a week already, so it never leads: any day is as good as another.
  if (homeless)
    due.push({
      since: homeless.journalDate,
      action: {
        kind: "endedUp",
        route: null,
        pauseId: homeless.id,
        item: name(homeless.item),
      },
    });
  return due;
}

const latestFirst = (a: { since: DateKey }, b: { since: DateKey }) =>
  a.since === b.since ? 0 : a.since < b.since ? 1 : -1;

/** The rest of the welcome for the first days, and then the two short sets of questions. */
function questions(data: Data, today: DateKey): TodayAction[] {
  const { onrampDoneAt } = profileOf(data);
  const since = daysBetween(journalDateFor(onrampDoneAt ?? 0), today);
  if (onrampStarted(data) && since < LIMITS.setupDays)
    return [{ kind: "questions", route: "/welcome", which: "setup" }];
  const which = laterQuestions(data, today);
  return which ? [{ kind: "questions", route: `/welcome?ask=${which}`, which }] : [];
}

function placeAction(data: Data, today: DateKey): TodayAction[] {
  const place = placeLeft(data, today);
  return place ? [{ kind: "place", ...place }] : [];
}

function checkIn(data: Data, today: DateKey): Due[] {
  const since = checkInDueOn(data);
  return since && since <= today
    ? [{ since, action: { kind: "checkIn", route: "/check-in" } }]
    : [];
}

/**
 * Offered until its page closes, to someone who was here in the last two days, so a gap is never
 * pointed out. One they had begun is always offered.
 */
function yesterday(data: Data, today: DateKey): TodayAction[] {
  const date = addDays(today, -1);
  const used = datesUsed(data);
  const started = begun(data, date);
  return !data.reflections[date] && (started || used.has(date) || used.has(addDays(date, -1)))
    ? [{ kind: "yesterday", route: `/reflect/${date}`, date, started }]
    : [];
}

/** Whether a look-back for this day was started and not saved. */
const begun = (data: Data, date: DateKey) => unfinishedDay(data, date) !== null;

function datesUsed(data: Data): Set<DateKey> {
  return new Set([
    ...Object.keys(data.reflections),
    ...practiceDates(data, "pause"),
    ...practiceDates(data, "sort"),
    ...list(data, "course").map((c) => journalDateFor(c.updatedAt)),
    journalDateFor(profileOf(data).onrampDoneAt ?? 0),
  ]);
}
