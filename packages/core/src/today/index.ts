/**
 * What Today shows: one thing that leads, help for this minute, and at most three quiet rows. It
 * looks at the time of day and at what is waiting. When there is nothing to do it says so, and that
 * is a finished day, not an empty one (P2, P3).
 *
 * The first that applies leads: a sort that is running, and then nothing else is on the page; the
 * day of an inspection; the day after it, how it went; a way out that isn't clear, or a step for a
 * letter; what they planned for today; a look-back left half-way; from late afternoon the look-back;
 * with a letter, a step in a room; and then the lesson. The rows come in one order too: the
 * look-back, whoever is coming back, the lesson, what waits for an answer, something unsafe, and
 * then the rest.
 */
import { needsCopy } from "../backup/needs-copy";
import { currentLesson, nextLesson } from "../course";
import type { Lesson } from "../course";
import { list, profileOf, settingsOf } from "../data";
import { worthKnowing } from "../insights/headline";
import type { RuleIdeas } from "../insights/headline";
import { closingFor, unfinishedDay } from "../reflect";
import { hopeOf, onrampStarted, practiceDates } from "../roadmap";
import { letterComesBack, letterToAskAbout, letterWaits, safetyForToday, visitOn } from "../safety";
import { restsFromSorting } from "../sort/places";
import { addDays, dayPartFor, daysBetween, journalDateFor } from "../time";
import type { Data, DateKey, Ms } from "../types";
import { HELP_NOW } from "./actions";
import type { HelpNow, Promised, TodayAction, TodayMood, TodayPlan } from "./actions";
import { askToday } from "./asks";
import { datesUsed, soFarToday } from "./been-here";
import { isEvening, isLateAfternoon } from "./evening";
import { placeLeft } from "./half-done";
import { mayOffer } from "./offered";
import { promisesDue } from "./promised";
import { letterRoomToday, theirNext } from "./theirs";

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
  rateOnToday,
  reminderToOffer,
  roomToAskAbout,
  undoOffer,
  unrateOnToday,
  withAskedOn,
} from "./asks";
export type { DidForHome, SoFar } from "./been-here";
export { isEvening, isPastMidnight } from "./evening";
export {
  askWhereTomorrow,
  mayComeByMail,
  notHereYet,
  sayWhereItIs,
  unsayWhereItIs,
  withoutASpot,
} from "./half-done";
export { lineFor } from "./lines";
export { isPutAway, noteShown, putAway, undoPutAway } from "./offered";
export { roomForLetter } from "./theirs";

/** The numbers here are guesses that nobody has tested (P11). */
const LIMITS = {
  /** How long without doing anything here before the greeting starts fresh. */
  awayDays: 5,
  rows: 3,
  /** A sort that ended this uncomfortable makes a hard day. */
  hardAt: 7,
  /** After a hard day, the offer to talk stays this long. */
  talkDays: 3,
  /** The answers to "How was the day overall?" that are Hard, and that are good. */
  hard: 1,
  good: 4,
} as const;

/**
 * `browser`: this one can't send reminders, and may clear what they wrote. `ruleIdeas`: the rules in
 * the words of content/patterns, to offer the one that fits what tempts them most.
 */
export function todayPlan(
  data: Data,
  now: Ms,
  days: readonly Lesson[],
  { browser = false, ruleIdeas }: { browser?: boolean; ruleIdeas?: RuleIdeas } = {},
): TodayPlan {
  const profile = profileOf(data);
  const { discreet } = settingsOf(data);
  const today = journalDateFor(now);
  const mine = profile.audience === "me";
  const plan = (
    mood: TodayMood,
    primary: TodayAction,
    rows: readonly (TodayAction | null | false)[] = [],
  ): TodayPlan => ({
    dayPart: dayPartFor(now),
    mood,
    primary,
    ...fit(rows.filter((a) => !!a && a !== primary) as TodayAction[]),
    helpNow: mine ? helpFor(data, today, mood, primary) : [],
  });
  const rest = (until: "evening" | "tomorrow" | "nothing") =>
    ({ kind: "rest", route: null, until }) as const;

  // No order of habits yet also means someone who came as a supporter and has switched since.
  if (!profile.onrampDoneAt || (mine && !profile.roadmap.length))
    return plan("day", { kind: "welcome", route: "/welcome", started: onrampStarted(data) });

  const offered = <A extends TodayAction>(action: A | null | undefined | false) =>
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

  // They are in the middle of it. Nothing else is held out until they are through.
  const place = placeLeft(data, now);
  if (place?.running) return plan("day", { kind: "place", ...place });

  const lookedBack = Boolean(data.reflections[today]);
  const evening = isEvening(data, now);
  const late = isLateAfternoon(data, now);
  const hasLetter = letterWaits(data);
  const soFar = late && hasLetter ? soFarToday(data, today) : null;
  const lookBack: TodayAction = {
    kind: "lookBack",
    route: `/reflect/${today}`,
    date: today,
    started: !lookedBack && begun(data, today),
    ...(soFar ? { soFar } : null),
  };
  const inspection = visitOn(data, today);
  const quietly = (say: "today" | "back" | "went", day: DateKey): TodayAction => ({
    kind: "quietLetter",
    route: say === "back" ? "/safety/letter?edit=new" : "/safety/letter",
    ...{ say, day },
  });
  const visit: TodayAction | null =
    inspection &&
    (discreet ? quietly("today", today) : { kind: "visit", route: "/safety/send", ...inspection });
  // Nobody has to do anything else after a hard sort. Somebody who comes today still comes.
  if (isHard(data, today) && (lookedBack || !visit))
    return lookedBack
      ? plan("hard", rest("tomorrow"))
      : plan("hard", rest(evening ? "tomorrow" : "nothing"), [offered(lookBack)]);

  const due = promisesDue(data, now);
  const promises = due.map((d) => d.action);
  // What can go back to the store for the last time is never folded away under the lessons.
  const lastDay = due.filter((d) => d.last).map((d) => d.action);
  const planned = due.find((d) => d.fresh)?.action;
  const lastNight = offered(yesterday(data, today));
  const begunLastNight = lastNight?.kind === "yesterday" && lastNight.started ? lastNight : null;

  const back = letterComesBack(data);
  const comesBack: TodayAction | null =
    back &&
    (discreet
      ? quietly("back", today)
      : { kind: "letterBack", route: "/safety/letter?edit=new", ...back });
  // The day is written. In the evening nothing else is held out: what they promised is there, and
  // words they left half-way, and the rest is for tomorrow.
  if (lookedBack && evening)
    return plan("done", rest("tomorrow"), [comesBack, ...promises, begunLastNight]);

  const went = letterToAskAbout(data, today);
  const howItWent: TodayAction | null = !went?.day
    ? null
    : discreet
      ? quietly("went", went.day)
      : { kind: "letterWent", route: null, from: went.from, day: went.day };
  // It is here as long as anything at home isn't right. With a letter it leads, whatever it is.
  // Without one it stops leading after some days that nobody took it up, and stays in its row.
  const open = safetyForToday(data, today);
  const safety: TodayAction | null = open && {
    kind: "safety",
    route: open.route,
    item: open.item,
    state: open.state,
  };
  const urgent = hasLetter ? safety : open?.leads ? offered(safety) : null;

  const lesson = offered(toRead);
  const learned = days.filter((d) => d.audience === "me" && data.course[d.id]?.completedAt);
  // The lessons lead while there are any. One a day is plenty, so nothing takes its place then.
  const allRead = !nextLesson(data, days, "me", today);
  const readToday = learned.some((d) => journalDateFor(data.course[d.id]!.completedAt!) === today);
  const theirs = allRead && !readToday ? offered(theirNext(data, today)) : null;
  // The day after a hard one asks nothing new about them.
  const gentle = isHard(data, addDays(today, -1));
  const tempting =
    gentle || profile.ruleOffered || !ruleIdeas ? null : worthKnowing(data, today, ruleIdeas);
  const here = daysBetween(journalDateFor(profile.onrampDoneAt), today);
  const daysHere = [...datesUsed(data)].sort();
  const lastHere = daysHere.filter((date) => date < today).at(-1);
  const copy = gentle ? null : needsCopy(data, now, { browser, lastHere });

  const tonight = lookedBack ? null : offered(lookBack);
  const begunToday = tonight?.started ? tonight : null;
  // Whoever comes to look at the home looks at the rooms too, so these are before the lessons.
  const inRooms = offered(letterRoomToday(data, today));
  const rows = [
    visit,
    late || begunToday ? tonight : null,
    ...lastDay,
    comesBack,
    inRooms,
    lesson,
    ...promises.filter((p) => !lastDay.includes(p)),
    safety,
    offered(tempting && { kind: "pattern" as const, route: "/patterns" as const, show: tempting }),
    lastNight,
    offered(place && { kind: "place" as const, ...place }),
    gentle ? null : askToday(data, today, { browser, dayDone: lookedBack }),
    copy && offered({ kind: "backup", route: "/settings/backup", afterGap: copy === "afterGap" }),
    inRooms ? null : theirs,
  ];
  if (lookedBack) return plan("done", rest("tomorrow"), rows);

  // Something for their home is done today: then the evening is for looking back on it.
  const didForHome = hasLetter ? !!soFar : practiceDates(data, "safe").has(today);
  // On the first evening they are only getting to know it, so the first lesson leads.
  const firstTime = here === 0 && !learned.length;
  const lead =
    visit ??
    howItWent ??
    (late && didForHome && tonight ? null : urgent) ??
    planned ??
    begunLastNight ??
    begunToday ??
    (late && !firstTime ? tonight : null) ??
    // With a letter the lessons are there to read, and none is put before the home.
    (safety ? null : inRooms) ??
    (hasLetter && safety ? null : lesson) ??
    (late ? tonight : null) ??
    offered(safety) ??
    theirs;
  const lastUsed = daysHere.at(-1) ?? today;
  const away = daysBetween(lastUsed, today) >= LIMITS.awayDays;
  // Nothing is said about finding everything as it was to somebody who has something due.
  const isDue = !!visit || !!howItWent || !!comesBack || !!safety || !!promises.length;
  return plan(
    away && !isDue ? "again" : "day",
    lead ?? rest(tonight ? "evening" : "nothing"),
    rows,
  );
}

/** Three rows. Never one that says "1 more is waiting": that one takes its place. */
function fit(all: readonly TodayAction[]): Pick<TodayPlan, "more" | "waiting"> {
  const over = all.slice(LIMITS.rows).filter(isPromised);
  const more = all.slice(0, LIMITS.rows);
  return over.length === 1 ? { more: [...more, ...over], waiting: [] } : { more, waiting: over };
}

/**
 * The same plan once the card has been answered. What would lead next is the first of the rows, so
 * that nothing new comes up under the button they have just pressed.
 */
export function withLeadAsRow(plan: TodayPlan): TodayPlan {
  const { primary, more, waiting } = plan;
  return primary.kind === "rest" ? plan : { ...plan, ...fit([primary, ...more, ...waiting]) };
}

/**
 * Whether what they would like at home stands at the top: every day, until they take it away. Not
 * while names stay off Today, because somebody else may see this screen.
 */
export const showsHope = (data: Data): boolean =>
  !!hopeOf(data) && !!profileOf(data).onrampDoneAt && !settingsOf(data).discreet;

const isPromised = (a: TodayAction): a is Promised =>
  a.kind === "goingOut" || a.kind === "waiting" || a.kind === "maybe" || a.kind === "letGo";

/**
 * Always there, under the same names. Someone to talk to comes first for some days after a day they
 * called Hard. After a harder sort, or a day that was a bit hard, it is there too and pushes nothing
 * down. A good day since ends both.
 */
function helpFor(
  data: Data,
  today: DateKey,
  mood: TodayMood,
  primary: TodayAction,
): readonly HelpNow[] {
  // On a hard day there is nothing to start, and someone to talk to.
  if (mood === "hard") return HELP_NOW.filter(({ kind }) => kind === "talk" || kind === "tempted");
  const rated = (date: DateKey) => data.reflections[date]?.dayRating ?? 0;
  const lately: DateKey[] = [];
  for (let n = 0; n <= LIMITS.talkDays && rated(addDays(today, -n)) < LIMITS.good; n++)
    lately.push(addDays(today, -n));
  const first = lately.some((date) => rated(date) === LIMITS.hard);
  const last = lately.some((date) => wroteHard(data, date) || sortedHard(data, date));
  // One door to the sort that is running. And after one that was too much, nothing about sorting.
  const sort = !(primary.kind === "place" && primary.running) && !restsFromSorting(data, today);
  const talk = HELP_NOW.filter(({ kind }) => kind === "talk");
  const others = HELP_NOW.filter(({ kind }) => kind !== "talk" && (kind !== "sort" || sort));
  return [...(first ? talk : []), ...others, ...(!first && last ? talk : [])];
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
