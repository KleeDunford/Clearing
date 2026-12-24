/**
 * Needing Clearing less (P3). When a habit has settled, the app offers to step back: fewer
 * reminders, a shorter look-back, or the next habit. One offer at a time, always declinable.
 *
 * Settling is judged by how often the person practiced and how it felt, never by what they kept or
 * let go. Every number here is a guess nobody has tested (P11).
 */
import { checkInsOf, checkInWorry } from "../check-in";
import { list, patchMain, profileOf, safetyOf, settingsOf } from "../data";
import { average } from "../insights/pattern";
import { openSafetyProblems, URGENT } from "../roadmap/habits";
import { letterWaits } from "../safety/letter";
import { addDays, daysBetween, journalDateFor, weekdayOf } from "../time";
import type { Change, Data, DateKey, HabitKey, LessKind, Ms, Rating10 } from "../types";

const FOUR_WEEKS = 28;
const EIGHT_WEEKS = 56;
/** "Most evenings": about five in seven. */
const mostEvenings = (days: number) => (days * 5) / 7;
/** How often in four weeks. The look-back is one of the five habits, so it settles like the others. */
const MIN_PRACTICE: Record<Exclude<HabitKey, "safe">, number> = {
  reflect: 12,
  pause: 8,
  sort: 4,
  place: 4,
};
/** At or below this on average, the pull or the discomfort has eased by the end. */
const EASED = 4;

/** After a yes, long enough to see how it goes. After a no, long enough to forget being asked. */
const AFTER_YES = 28;
const AFTER_NO = 84;
/** Any answer also keeps the other offers quiet for a while. */
const OTHERS_WAIT = 14;

export type LessOffer =
  /** `keep`: the weekdays that stay, 0 = Sunday. Empty: no reminder at all. */
  | { kind: "fewerReminders"; lookBacks: number; keep: number[] }
  | { kind: "shorterLookBack"; lookBacks: number }
  /** `settled` is the habit in focus. `next` is null when every other habit has settled too. */
  | { kind: "nextHabit"; settled: HabitKey; next: HabitKey | null };

/* ------------------------------------------------------------------- reading */

/** At most one offer, or null. */
export function needItLess(data: Data, today: DateKey): LessOffer | null {
  if (hardRightNow(data, today)) return null;
  const { lessAskAgain = {} } = settingsOf(data);
  const offers = [
    fewerReminders(data, today),
    nextHabit(data, today),
    shorterLookBack(data, today),
  ];
  return offers.find((o) => o !== null && (lessAskAgain[o.kind] ?? today) <= today) ?? null;
}

/**
 * Someone who has said this month that it weighs on them is not told they need less help, and
 * neither is someone with a letter about their home.
 */
function hardRightNow(data: Data, today: DateKey): boolean {
  if (letterWaits(data)) return true;
  const last = checkInsOf(data).at(-1);
  return !!last && inWindow(last.journalDate, today) && checkInWorry(data).length > 0;
}

function fewerReminders(data: Data, today: DateKey): LessOffer | null {
  const { on, weekdays } = settingsOf(data).reminder;
  const dates = lookBackDates(data, today, FOUR_WEEKS);
  if (!on || !weekdays.length || dates.length < mostEvenings(FOUR_WEEKS)) return null;
  // Seven, then three, then one, then none: the reminder stays where the habit is weakest.
  const howMany = weekdays.length > 3 ? 3 : weekdays.length > 1 ? 1 : 0;
  const timesOn = (day: number) => dates.filter((d) => weekdayOf(d) === day).length;
  const spread = [0, 3, 5, 1, 4, 2, 6];
  const keep = [...weekdays]
    .sort((a, b) => timesOn(a) - timesOn(b) || spread.indexOf(a) - spread.indexOf(b))
    .slice(0, howMany)
    .sort((a, b) => a - b);
  return { kind: "fewerReminders", lookBacks: dates.length, keep };
}

function shorterLookBack(data: Data, today: DateKey): LessOffer | null {
  const lookBacks = lookBackDates(data, today, EIGHT_WEEKS).length;
  if (settingsOf(data).shortLookBack || lookBacks < mostEvenings(EIGHT_WEEKS)) return null;
  return { kind: "shorterLookBack", lookBacks };
}

function nextHabit(data: Data, today: DateKey): LessOffer | null {
  const { roadmap, settled: done = [], roadmapAskedOn } = profileOf(data);
  // The first habit they haven't called settled is the one being built now.
  const open = roadmap.filter((habit) => !done.includes(habit));
  const settled = open[0];
  if (!settled || !hasSettled(data, settled, today)) return null;
  // The roadmap can also change in other ways. One question about it a month is enough, but
  // someone who has cleared the way since then has nothing to wait for.
  const fixed = Object.values(safetyOf(data).fixedAt).map((at) => journalDateFor(at));
  const news = settled === "safe" && fixed.some((date) => date >= (roadmapAskedOn ?? date));
  if (roadmapAskedOn && inWindow(roadmapAskedOn, today) && !news) return null;
  const next = open.find((habit) => !hasSettled(data, habit, today)) ?? null;
  return { kind: "nextHabit", settled, next };
}

function hasSettled(data: Data, habit: HabitKey, today: DateKey): boolean {
  switch (habit) {
    case "reflect": {
      const dates = lookBackDates(data, today, FOUR_WEEKS);
      const recent = dates.map((journalDate) => ({ journalDate }));
      return regular(recent, today, MIN_PRACTICE.reflect);
    }
    case "pause": {
      const recent = list(data, "pauses").filter((p) => inWindow(p.journalDate, today));
      return regular(recent, today, MIN_PRACTICE.pause) && eased(recent.map((p) => p.urgeAfter));
    }
    case "sort": {
      const recent = list(data, "sorts").filter((s) => inWindow(s.journalDate, today));
      return regular(recent, today, MIN_PRACTICE.sort) && eased(recent.map((s) => s.end));
    }
    case "place": {
      const done = list(data, "rooms")
        .flatMap((r) => r.steps.filter((s) => !s.safety))
        .flatMap((s) => (s.doneAt === null ? [] : [{ journalDate: journalDateFor(s.doneAt) }]))
        .filter((s) => inWindow(s.journalDate, today));
      return regular(done, today, MIN_PRACTICE.place);
    }
    case "safe": {
      const { answers, fixedAt } = safetyOf(data);
      const fine = URGENT.every((item) => answers[item] === "ok" || answers[item] === "na");
      const fixed = URGENT.some((item) => fixedAt[item]);
      return !openSafetyProblems(data).length && (fine || fixed);
    }
  }
}

function inWindow(date: DateKey, today: DateKey, days = FOUR_WEEKS): boolean {
  const ago = daysBetween(date, today);
  return ago >= 0 && ago < days;
}

function lookBackDates(data: Data, today: DateKey, days: number): DateKey[] {
  return Object.keys(data.reflections).filter((date) => inWindow(date, today, days));
}

/** Often enough, and in at least three of the last four weeks: one busy day is not a habit. */
function regular(done: { journalDate: DateKey }[], today: DateKey, atLeast: number): boolean {
  const weeks = new Set(done.map((r) => Math.floor(daysBetween(r.journalDate, today) / 7)));
  return done.length >= atLeast && weeks.size >= 3;
}

/** Nobody is told to move on while it still feels hard. Without ratings, how often is enough. */
function eased(ratings: (Rating10 | null)[]): boolean {
  return average(ratings.filter((r) => r !== null)) <= EASED;
}

/* ------------------------------------------------------------------- writing */

/** Says yes to an offer. */
export function applyLess(data: Data, offer: LessOffer, now: Ms): Change[] {
  const lessAskAgain = askAgain(data, offer.kind, AFTER_YES, now);
  const { reminder } = settingsOf(data);
  switch (offer.kind) {
    case "fewerReminders":
      return [
        patchMain(
          data,
          "settings",
          {
            lessAskAgain,
            // Turned off, it keeps its evenings, so turning it on again is one tap.
            reminder: offer.keep.length
              ? { ...reminder, weekdays: offer.keep }
              : { ...reminder, on: false },
          },
          now,
        ),
      ];
    case "shorterLookBack":
      return [patchMain(data, "settings", { lessAskAgain, shortLookBack: true }, now)];
    case "nextHabit": {
      const { roadmap, settled = [] } = profileOf(data);
      // Any habit between the two has settled as well, or it would have been next.
      const past = offer.next ? roadmap.slice(0, roadmap.indexOf(offer.next)) : roadmap;
      return [
        patchMain(data, "settings", { lessAskAgain }, now),
        patchMain(
          data,
          "profile",
          { settled: [...new Set([...settled, ...past])], roadmapAskedOn: journalDateFor(now) },
          now,
        ),
      ];
    }
  }
}

/** Says no. The same offer stays away for twelve weeks. */
export function declineLess(data: Data, offer: LessOffer, now: Ms): Change[] {
  const lessAskAgain = askAgain(data, offer.kind, AFTER_NO, now);
  const changes = [patchMain(data, "settings", { lessAskAgain }, now)];
  return offer.kind === "nextHabit"
    ? [...changes, patchMain(data, "profile", { roadmapAskedOn: journalDateFor(now) }, now)]
    : changes;
}

function askAgain(data: Data, kind: LessKind, days: number, now: Ms) {
  const today = journalDateFor(now);
  const later = addDays(today, OTHERS_WAIT);
  const next: Partial<Record<LessKind, DateKey>> = { [kind]: addDays(today, days) };
  for (const other of ["fewerReminders", "shorterLookBack", "nextHabit"] as const) {
    if (other === kind) continue;
    const already = settingsOf(data).lessAskAgain?.[other];
    next[other] = already && already > later ? already : later;
  }
  return next;
}
