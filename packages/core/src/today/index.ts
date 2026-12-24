/**
 * What Today shows: one thing that leads, help for this minute, and at most three quiet rows. It
 * looks at the time of day and at what is waiting. When there is nothing to do it says so, and that
 * is a finished day, not an empty one (P2, P3).
 *
 * The first that applies leads: a sort that is running, what they said they'd come back to today, a
 * look-back left half-way, from late afternoon the look-back, a way out that isn't clear, and then
 * the lesson. The rows come in one order too: something unsafe, tonight's look-back, what waits for
 * an answer, what was left with more to do, one question, and what else there is.
 */
import { needsCopy } from "../backup/needs-copy";
import { currentLesson, nextLesson } from "../course";
import type { Lesson } from "../course";
import { list, profileOf, settingsOf } from "../data";
import { closingFor, unfinishedDay } from "../reflect";
import { onrampStarted, practiceDates } from "../roadmap";
import { openLetter, safetyForToday } from "../safety";
import { restsFromSorting } from "../sort/places";
import { addDays, dayPartFor, daysBetween, journalDateFor } from "../time";
import type { Data, DateKey, Ms } from "../types";
import { HELP_NOW } from "./actions";
import type { HelpNow, Promised, TodayAction, TodayMood, TodayPlan } from "./actions";
import { askToday } from "./asks";
import { isEvening, isLateAfternoon } from "./evening";
import { placeLeft } from "./half-done";
import { mayOffer } from "./offered";
import { promisesDue } from "./promised";
import { theirNext } from "./theirs";

export { HELP_NOW } from "./actions";
export type {
  Asking,
  HelpNow,
  Offer,
  Promised,
  TodayAction,
  TodayMood,
  TodayPlan,
} from "./actions";
export {
  answerOffer,
  habitToTakeUp,
  reminderToOffer,
  roomToAskAbout,
  undoOffer,
  withAskedOn,
} from "./asks";
export { isEvening, isPastMidnight } from "./evening";
export { mayComeByMail, notHereYet, sayWhereItIs, unsayWhereItIs, withoutASpot } from "./half-done";
export { lineFor } from "./lines";
export { isPutAway, noteShown, putAway, undoPutAway } from "./offered";

/** The numbers here are guesses that nobody has tested (P11). */
const LIMITS = {
  /** How long without a note before the greeting starts fresh. */
  awayDays: 5,
  rows: 3,
  /** A sort that ended this uncomfortable makes a hard day. */
  hardAt: 7,
  /** After a hard day, the offer to talk stays this long. */
  talkDays: 3,
  hopeDays: 3,
} as const;

/** `browser`: here a page keeps their words, and a browser may clear it. It can't send reminders. */
export function todayPlan(
  data: Data,
  now: Ms,
  days: readonly Lesson[],
  { browser = false }: { browser?: boolean } = {},
): TodayPlan {
  const profile = profileOf(data);
  const today = journalDateFor(now);
  const mine = profile.audience === "me";
  const plan = (
    mood: TodayMood,
    primary: TodayAction,
    rows: readonly (TodayAction | null | false)[] = [],
  ): TodayPlan => {
    const all = rows.filter((a) => !!a && a !== primary) as TodayAction[];
    const more = all.slice(0, LIMITS.rows);
    return {
      dayPart: dayPartFor(now),
      mood,
      primary,
      more,
      waiting: all.slice(LIMITS.rows).filter(isPromised),
      helpNow: mine ? helpFor(data, today, mood, primary) : [],
    };
  };
  const rest = (until: "evening" | "tomorrow" | "nothing") =>
    ({ kind: "rest", route: null, until }) as const;

  // No roadmap yet also means someone who came as a supporter and has switched since.
  if (!profile.onrampDoneAt || (mine && !profile.roadmap.length))
    return plan("day", { kind: "welcome", route: "/welcome", started: onrampStarted(data) });

  const offered = <A extends TodayAction>(action: A | null) =>
    action && mayOffer(data, action, today) ? action : null;
  const next = currentLesson(data, days, profile.audience, today);
  const toRead: TodayAction | null = next && {
    kind: "lesson",
    route: `/course/${next.day.id}`,
    dayId: next.day.id,
    started: next.status === "inProgress",
    reason: next.reason,
  };
  if (!mine) return plan("day", toRead ?? rest("tomorrow"));

  const lookedBack = Boolean(data.reflections[today]);
  const evening = isEvening(data, now);
  const late = isLateAfternoon(data, now);
  const lookBack: TodayAction = {
    kind: "lookBack",
    route: `/reflect/${today}`,
    date: today,
    started: !lookedBack && begun(data, today),
  };
  const place = placeLeft(data, now);
  const running: TodayAction | null = place?.running ? { kind: "place", ...place } : null;
  if (!running && isHard(data, today))
    return lookedBack
      ? plan("hard", rest("tomorrow"))
      : plan("hard", rest(evening ? "tomorrow" : "nothing"), [offered(lookBack)]);

  // It is here as long as anything at home isn't right. Without a letter it stops leading after some
  // days that nobody took it up, and stays in its row.
  const open = safetyForToday(data, today);
  const safety: TodayAction | null = open && {
    kind: "safety",
    route: open.route,
    item: open.item,
    state: open.state,
  };
  const wayOut = open?.leads && (openLetter(data) || offered(safety)) ? safety : null;
  const due = promisesDue(data, now);
  const promises = due.map((d) => d.action);
  const fresh = due.find((d) => d.fresh)?.action;
  const lastNight = offered(yesterday(data, today));
  const begunLastNight = lastNight?.kind === "yesterday" && lastNight.started ? lastNight : null;

  // The day is written. In the evening nothing else is held out: what they promised is there, and
  // words they left half-way, and the rest is for tomorrow.
  if (lookedBack && evening && !running)
    return plan("done", rest("tomorrow"), [...promises, begunLastNight]);

  const lesson = offered(toRead);
  const learned = days.filter((d) => d.audience === "me" && data.course[d.id]?.completedAt);
  // The lessons lead while there are any. One a day is plenty, so nothing takes its place then.
  const allRead = !nextLesson(data, days, "me", today);
  const readToday = learned.some((d) => journalDateFor(data.course[d.id]!.completedAt!) === today);
  const theirs = allRead && !readToday ? offered(theirNext(data, today)) : null;
  const lastHere = [...datesUsed(data)]
    .filter((date) => date < today)
    .sort()
    .at(-1);
  // The day after a hard one asks nothing new about them.
  const gentle = isHard(data, addDays(today, -1));
  const ask = gentle ? null : askToday(data, today, { browser, dayDone: lookedBack });
  const copy = gentle ? null : needsCopy(data, now, { browser, lastHere });
  const keepCopy =
    copy && offered({ kind: "backup", route: "/settings/backup", afterGap: copy === "afterGap" });
  const rows = (tonight: TodayAction | null) => [
    safety,
    tonight,
    ...promises,
    running ?? offered(place && { kind: "place", ...place }),
    lastNight,
    keepCopy,
    ask,
    lesson,
    theirs,
  ];
  if (lookedBack && !running) return plan("done", rest("tomorrow"), rows(null));

  const tonight = offered(lookBack);
  const begunToday = tonight?.kind === "lookBack" && tonight.started ? tonight : null;
  // On the first evening they are only getting to know it, so the way out or the first lesson leads.
  const firstTime = journalDateFor(profile.onrampDoneAt) === today && !learned.length;
  const lead =
    running ??
    fresh ??
    begunLastNight ??
    begunToday ??
    (late && !firstTime ? tonight : null) ??
    wayOut ??
    lesson ??
    (late ? tonight : null) ??
    theirs ??
    safety;
  const lastUsed = [...datesUsed(data)].sort().at(-1) ?? today;
  const away = daysBetween(lastUsed, today) >= LIMITS.awayDays;
  return plan(
    away ? "again" : "day",
    lead ?? rest(tonight ? "evening" : "nothing"),
    rows(late || begunToday ? tonight : null),
  );
}

/**
 * The same plan once the card has been answered. What would lead next is the first of the rows, so
 * that nothing new comes up under the button they have just pressed.
 */
export function withLeadAsRow(plan: TodayPlan): TodayPlan {
  const { primary, more, waiting } = plan;
  if (primary.kind === "rest") return plan;
  const all = [primary, ...more];
  return {
    ...plan,
    more: all.slice(0, LIMITS.rows),
    waiting: [...all.slice(LIMITS.rows).filter(isPromised), ...waiting],
  };
}

/** Whether what they would like at home stands under the greeting: in their first days. */
export function showsHope(data: Data, today: DateKey): boolean {
  const { onrampDoneAt } = profileOf(data);
  // Somebody else may see this screen.
  if (!onrampDoneAt || settingsOf(data).discreet) return false;
  return daysBetween(journalDateFor(onrampDoneAt), today) < LIMITS.hopeDays;
}

const isPromised = (a: TodayAction): a is Promised =>
  a.kind === "waiting" || a.kind === "maybe" || a.kind === "letGo";

/** Always there, under the same names. */
function helpFor(
  data: Data,
  today: DateKey,
  mood: TodayMood,
  primary: TodayAction,
): readonly HelpNow[] {
  // On a hard day there is nothing to start, and someone to talk to.
  if (mood === "hard") return HELP_NOW.filter(({ kind }) => kind === "talk" || kind === "tempted");
  const hardLately = Array.from({ length: LIMITS.talkDays + 1 }, (_, n) => addDays(today, -n));
  const talk = hardLately.some((date) => wroteHard(data, date) || sortedHard(data, date));
  // One door to the sort that is running. And after one that was too much, nothing about sorting.
  const sort = !(primary.kind === "place" && primary.running) && !restsFromSorting(data, today);
  return HELP_NOW.filter(({ kind }) => (kind === "talk" ? talk : kind === "sort" ? sort : true));
}

/** A day they called hard. */
const wroteHard = (data: Data, date: DateKey) =>
  !!data.reflections[date] && closingFor(data.reflections[date]) === "hard";
/** A sort that ended hard, or that was too much. */
const sortedHard = (data: Data, date: DateKey) =>
  list(data, "sorts").some(
    (s) =>
      s.journalDate === date &&
      !s.firstTry &&
      ((s.end ?? 0) >= LIMITS.hardAt || s.leaveAlone === "tooMuch"),
  );
/** What they write about the whole day counts for more than one hour of it. Nothing is asked then. */
const isHard = (data: Data, date: DateKey) =>
  data.reflections[date] ? wroteHard(data, date) : sortedHard(data, date);

/**
 * Offered until its page closes, to someone who was here in the last two days, so a gap is never
 * pointed out. One they had begun is always offered.
 */
function yesterday(data: Data, today: DateKey): TodayAction | null {
  const date = addDays(today, -1);
  const used = datesUsed(data);
  const started = begun(data, date);
  return !data.reflections[date] && (started || used.has(date) || used.has(addDays(date, -1)))
    ? { kind: "yesterday", route: `/reflect/${date}`, date, started }
    : null;
}

/** Whether a look-back for this day was started and not saved. */
const begun = (data: Data, date: DateKey) => unfinishedDay(data, date) !== null;

function datesUsed(data: Data): Set<DateKey> {
  return new Set([
    ...Object.keys(data.reflections),
    ...practiceDates(data, "pause"),
    ...practiceDates(data, "sort"),
    ...practiceDates(data, "safe"),
    ...list(data, "course").map((c) => journalDateFor(c.updatedAt)),
    journalDateFor(profileOf(data).onrampDoneAt ?? 0),
  ]);
}
