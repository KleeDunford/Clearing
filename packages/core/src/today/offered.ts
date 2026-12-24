/**
 * What Today has offered, and what was put away. Nothing here is a mark against anyone: it is how
 * the app knows to step back. Anything it offers by itself goes away for a week with one X, and
 * what nobody takes up steps back without one. Its page is always still there, elsewhere.
 *
 * What they said they'd come back to is never kept here: it is asked until they answer.
 */
import { lessonAwayKey } from "../course";
import { applyChanges, list, patchMain, profileOf, safetyOf, settingsOf } from "../data";
import { closeLater, dropOnramp } from "../roadmap";
import { safetyNotToday, undoSafetyNotToday } from "../safety";
import { leavePlaceAlone } from "../sort/places";
import { addDays, daysBetween, journalDateFor } from "../time";
import type { Change, Data, DateKey, Ms, OnToday } from "../types";
import type { TodayAction } from "./actions";

const WEEK = 7;
const MONTH = 28;
/**
 * On how many days it is there before it steps back to once a week, or once a month for a copy.
 * Guesses (P11). The lessons have a rule of their own, in course/next.ts. Something unsafe only
 * stops leading then: its row stays.
 */
const DAYS_SHOWN = { safety: 5, place: 1, backup: 3, yesterday: 2 } as const;
/** Held out no more after that: they said no by leaving it. */
const NO_MORE: readonly TodayAction["kind"][] = ["yesterday"];
/** An entry nobody has met for this long says nothing any more. */
const FORGET_AFTER = 60;

const all = (data: Data) => settingsOf(data).onToday ?? {};

/** What an X puts away. Null for what is answered instead, and for what has a rule of its own. */
function awayKey(action: TodayAction): string | null {
  switch (action.kind) {
    case "questions":
    case "endedUp":
    case "checkIn":
    case "offer":
      return "questions";
    // One with words in it goes by its day. The next day's is another one.
    case "lookBack":
    case "yesterday":
      return action.started ? `${action.kind}:${action.date}` : action.kind;
    case "lesson":
    case "backup":
    case "roomStep":
    case "pattern":
      return action.kind;
    default:
      return null;
  }
}

/** One set of questions, by itself: put away twice, it is closed. */
const setKey = ({ which }: Extract<TodayAction, { kind: "questions" }>) => `questions:${which}`;

/** What counts the days it was there: a step done starts them again. */
function shownKey(data: Data, action: TodayAction): string | null {
  switch (action.kind) {
    case "safety": {
      const { fixedAt, stepsDone = {} } = safetyOf(data);
      const steps = Object.values(stepsDone).flat().length + Object.keys(fixedAt).length;
      return `safety:${action.item}:${steps}`;
    }
    case "place":
      return action.sortId && `place:${action.sortId}`;
    case "backup":
      return "backup:shown";
    // Whoever writes in the evening they skipped takes it up, and the count starts again.
    case "yesterday":
      return action.started ? null : `yesterday:${writtenLater(data)}`;
    default:
      return null;
  }
}

/** How many days they wrote about once the day was over. */
const writtenLater = (data: Data) =>
  list(data, "reflections").filter((r) => journalDateFor(r.createdAt) > r.id).length;

const isAway = (data: Data, key: string | null, today: DateKey) => {
  const back = key && all(data)[key]?.back;
  return !!back && today < back;
};
export const questionsRest = (data: Data, today: DateKey) => isAway(data, "questions", today);
/** Whether Today may hold it out: not put away, and not there for days without being taken up. */
export function mayOffer(data: Data, action: TodayAction, today: DateKey): boolean {
  if (isAway(data, awayKey(action), today)) return false;
  // "Write about yesterday" asks for the same thing, twelve hours later.
  if (action.kind === "yesterday" && !action.started && isAway(data, "lookBack", today))
    return false;
  const key = shownKey(data, action);
  const shown = key ? all(data)[key] : undefined;
  if (!shown || shown.last === today) return true;
  const { days, last } = shown;
  if (days < DAYS_SHOWN[action.kind as keyof typeof DAYS_SHOWN]) return true;
  if (action.kind === "backup") return !!action.afterGap || daysBetween(last, today) >= MONTH;
  if (NO_MORE.includes(action.kind)) return false;
  return daysBetween(last, today) >= WEEK;
}

/** Without what is over and forgotten, so that it never grows. */
function keep(data: Data, more: Record<string, OnToday>, today: DateKey, now: Ms): Change[] {
  const old = Object.entries(all(data)).filter(
    ([, { last, back }]) =>
      (back && back > today) || Math.abs(daysBetween(last, today)) <= FORGET_AFTER,
  );
  return [patchMain(data, "settings", { onToday: { ...Object.fromEntries(old), ...more } }, now)];
}

/** Notes what is on Today now, once a day for each. */
export function noteShown(data: Data, actions: readonly TodayAction[], now: Ms): Change[] {
  const today = journalDateFor(now);
  const more: Record<string, OnToday> = {};
  for (const action of actions) {
    const key = shownKey(data, action);
    const before = key ? all(data)[key] : undefined;
    if (key && before?.last !== today) more[key] = { days: (before?.days ?? 0) + 1, last: today };
  }
  return Object.keys(more).length ? keep(data, more, today, now) : [];
}

/** For something without an action of its own, such as who came by. */
export const isPutAway = (data: Data, what: "visitors", today: DateKey) =>
  isAway(data, what, today);

/** Closed for a while: they said no to it. Twelve weeks is long enough to forget being asked. */
const AFTER_NO = 84;
export const closeOffer = (data: Data, key: string, now: Ms): Change[] => {
  const today = journalDateFor(now);
  return keep(
    data,
    { [key]: { days: 0, last: today, back: addDays(today, AFTER_NO) } },
    today,
    now,
  );
};
export const isClosed = isAway;

/**
 * The X. It is away for a week, and a question about them takes every other question with it. The
 * same set of questions put away twice is not asked again. A spot stays where they sort, and nothing
 * brings it up until they have been there once more.
 */
export function putAway(data: Data, what: TodayAction | "visitors", now: Ms): Change[] {
  const today = journalDateFor(now);
  if (what !== "visitors" && what.kind === "place")
    return leavePlaceAlone(data, what.sortId, true, now);
  // Only until tomorrow, and only this one: the next thing on the list stands there instead.
  if (what !== "visitors" && what.kind === "safety") return safetyNotToday(data, what.item, now);
  const key = what === "visitors" ? what : awayKey(what);
  // Pressed twice is pressed once.
  if (!key || isAway(data, key, today)) return [];
  const away: OnToday = { days: 0, last: today, back: addDays(today, WEEK) };
  // This one also loses its place in front: course/next.
  if (what !== "visitors" && what.kind === "lesson")
    return keep(
      data,
      { [key]: away, [lessonAwayKey(what.dayId)]: { days: 0, last: today } },
      today,
      now,
    );
  if (what === "visitors" || what.kind !== "questions")
    return keep(data, { [key]: away }, today, now);
  const set = setKey(what);
  const changes = keep(data, { [key]: away, [set]: away }, today, now);
  if (!all(data)[set]?.back) return changes;
  const after = applyChanges(data, changes);
  const close =
    what.which === "setup" ? dropOnramp(after, now) : closeLater(after, what.which, false, now);
  return [...changes, ...close];
}

/** Takes the X back. `before` is everything as it was when they pressed it. */
export function undoPutAway(
  data: Data,
  what: TodayAction | "visitors",
  before: Data,
  now: Ms,
): Change[] {
  if (what !== "visitors" && what.kind === "place")
    return leavePlaceAlone(data, what.sortId, false, now);
  if (what !== "visitors" && what.kind === "safety")
    return undoSafetyNotToday(data, what.item, now);
  const key = what === "visitors" ? what : awayKey(what);
  if (!key) return [];
  // What was put away since stays away.
  const was = all(before);
  const put = [
    key,
    ...(what !== "visitors" && what.kind === "questions" ? [setKey(what)] : []),
    ...(what !== "visitors" && what.kind === "lesson" ? [lessonAwayKey(what.dayId)] : []),
  ];
  const others = Object.entries(all(data)).filter(([k]) => !put.includes(k));
  const again = put.flatMap((k) => (was[k] ? [[k, was[k]] as const] : []));
  const onToday = Object.fromEntries([...others, ...again]);
  const changes = [patchMain(data, "settings", { onToday }, now)];
  if (what === "visitors" || what.kind !== "questions") return changes;
  if (!was[setKey(what)]?.back) return changes;
  // It was the second X, which closed them.
  const { answers, asked } = profileOf(before);
  return [...changes, patchMain(data, "profile", { answers, asked }, now)];
}
