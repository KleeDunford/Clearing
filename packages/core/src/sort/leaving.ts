/**
 * What is on its way out: a let-go pile, a part of it that goes another way, one thing they decided
 * about, a Maybe box they let go, or what makes room for something else. To the person it is all the
 * same: it leaves some way, on a day they picked.
 *
 * On the morning of its day it goes out today (`goingOutToday`). In the evening they are asked
 * whether it is gone (`leavingToAsk`), and then every day until there is an answer. Until then all of
 * it can be seen with its day (`stillLeaving`). This is the one place that says what is asked, and
 * when: Today, What's waiting, the look-back and the box's own page all read it here.
 */
import { list, put } from "../data";
import { keepDay } from "../pause/decided";
import { addDays, daysBetween, isDateKey, journalDateFor } from "../time";
import { isEvening } from "../today/evening";
import type {
  Change,
  Data,
  DateKey,
  Id,
  LeavingPlan,
  MaybeBox,
  Ms,
  OtherWay,
  SortSession,
  WayOut,
} from "../types";

/** Which record holds the plan. Give it back as it came: the id can be that of a part of a pile. */
export interface LeavingRef {
  from: "sort" | "maybeBox" | "pause";
  id: Id;
}
export interface Leaving extends LeavingRef {
  /** What was in it, in a word or two of theirs. Blank when they didn't say, and for a box. */
  what: string;
  /** The spot the pile came from, or what the box is called. Can be blank too. */
  name: string;
  plan: LeavingPlan;
  /** What they took home, when this leaves to make room for it. */
  makesRoomFor?: string;
}

/** A part of a pile that leaves its own way goes by the sort and its place in the list. */
const PART = "~";
export const partId = (sortId: Id, n: number): Id => `${sortId}${PART}${n}`;
/** The sort that a part belongs to. Null for an id that is not a part's. */
export const sortOfPart = (id: Id): Id | null => (id.includes(PART) ? id.split(PART)[0]! : null);
function partOf(data: Data, id: Id): { sort: SortSession; n: number; part: OtherWay } | null {
  const [sortId = "", n] = id.split(PART);
  const sort = n === undefined ? undefined : data.sorts[sortId];
  const part = sort?.alsoLeaves?.[Number(n)];
  return sort && part ? { sort, n: Number(n), part } : null;
}

/** Everything with a plan that hasn't left yet, the first to go first. */
export function stillLeaving(data: Data): Leaving[] {
  const all: (Omit<Leaving, "plan"> & { plan?: LeavingPlan | null })[] = [
    ...list(data, "sorts").flatMap(
      ({ id, area: name, letGoWhat = "", letGoPlan, alsoLeaves = [] }) => [
        { from: "sort" as const, id, what: letGoWhat, name, plan: letGoPlan },
        ...alsoLeaves.map(({ what, plan }, n) => ({
          from: "sort" as const,
          id: partId(id, n),
          what,
          name,
          plan,
        })),
      ],
    ),
    ...list(data, "maybeBoxes").map(({ id, label, letGoPlan }) => ({
      from: "maybeBox" as const,
      id,
      what: "",
      name: label,
      plan: letGoPlan,
    })),
    ...list(data, "pauses").map(({ id, letGoWhat = "", letGoPlan, item }) => ({
      from: "pause" as const,
      id,
      what: letGoWhat,
      name: "",
      // With a way it is the thing itself, on its way back to the store.
      ...(letGoPlan?.way ? null : { makesRoomFor: item }),
      plan: letGoPlan,
    })),
  ];
  return all
    .flatMap(({ plan, ...leaving }) => (plan && !plan.done ? [{ ...leaving, plan }] : []))
    .sort((a, b) => daysBetween(b.plan.when, a.plan.when));
}

/* ------------------------------------------------------------ on which day what */

/**
 * The day since when "Is it gone?" is being asked, or null while it isn't. Never before the evening
 * of the day they picked. Then every day until there is an answer, and Today keeps it on a quiet
 * row. "Not today" means tomorrow, and that is a day like any other: it goes out that morning.
 */
export function askedSince(plan: LeavingPlan, today: DateKey, evening: boolean): DateKey | null {
  const days = daysBetween(plan.when, today);
  if (plan.done || days < 0 || plan.notToday === today) return null;
  return days > 0 || evening ? plan.when : null;
}

/**
 * What "Is it gone?" is asked about now. `since` says how fresh the question is: the last day it can
 * go back is something new, and so is that it has passed.
 */
export function leavingToAsk(data: Data, now: Ms): (Leaving & { since: DateKey })[] {
  const today = journalDateFor(now);
  const evening = isEvening(data, now);
  return stillLeaving(data).flatMap((leaving) => {
    const { plan } = leaving;
    const since = askedSince(plan, today, evening);
    if (!since) return [];
    if (lastDayBack(plan, today)) return [{ ...leaving, since: today }];
    const late = plan.lateSaid ? null : lastDayGone(plan, today);
    return [{ ...leaving, since: late && late >= since ? addDays(late, 1) : since }];
  });
}

/** What it takes to know about the last day something can go back to the store. */
type GoesBack = Pick<LeavingPlan, "way" | "backBy"> & Partial<LeavingPlan>;
/** The last day it can go back, for something that does and is still at home. */
const backBefore = ({ way, backBy, done }: GoesBack): DateKey | null =>
  way === "return" && backBy && !done ? backBy : null;

/** That day when it is today or tomorrow. Null the rest of the time: nothing counts down. */
export function lastDayBack(plan: GoesBack, today: DateKey): DateKey | null {
  const backBy = backBefore(plan);
  const days = backBy && daysBetween(today, backBy);
  return days === 0 || days === 1 ? backBy : null;
}
/** That day once it has gone by. */
export function lastDayGone(plan: GoesBack, today: DateKey): DateKey | null {
  const backBy = backBefore(plan);
  return backBy && backBy < today ? backBy : null;
}
/** Whether it would leave after that day. */
export function isAfterLastDay(plan: GoesBack, when: DateKey): boolean {
  const backBy = backBefore(plan);
  return !!backBy && when > backBy;
}

/**
 * What goes out today, from the morning until it is asked about in the evening. What can go back to
 * the store for the last time today or tomorrow is here as well, whichever day they had picked.
 * Nothing is here and in `leavingToAsk` at once.
 */
export function goingOutToday(data: Data, now: Ms): Leaving[] {
  const today = journalDateFor(now);
  const evening = isEvening(data, now);
  return stillLeaving(data).filter(
    ({ plan }) =>
      !askedSince(plan, today, evening) &&
      plan.notToday !== today &&
      (plan.when === today || lastDayBack(plan, today) !== null),
  );
}

/**
 * With the last day it can go back. Something that goes back is planned for that day at the latest.
 * They can still pick a later one: then they read that it is (`isAfterLastDay`).
 */
export function backByDay<P extends Pick<LeavingPlan, "when" | "backBy">>(
  { backBy: _was, ...plan }: P,
  backBy: DateKey | null,
): Omit<P, "backBy"> & { backBy?: DateKey } {
  if (!backBy || !isDateKey(backBy)) return plan;
  return { ...plan, when: plan.when > backBy ? backBy : plan.when, backBy };
}

/**
 * The plan to save from what they picked on a page. What has been said about it since it was last
 * saved stays: that it has left, or "not today".
 */
export function planToSave(
  { way, when, backBy }: Pick<LeavingPlan, "way" | "when" | "backBy">,
  before?: LeavingPlan | null,
): LeavingPlan {
  const { backBy: _was, ...said } = before ?? { done: false };
  return { ...said, way, when, ...(way === "return" && backBy ? { backBy } : null) };
}

/* ------------------------------------------------------------------ the answers */

/** "tomorrow" is "Not today". For a day of their own see `moveLeaving`. */
export type LeavingAnswer = "left" | "tomorrow" | "kept";

/** The plan as it is now. */
export function leavingPlanOf(data: Data, { from, id }: LeavingRef): LeavingPlan | null {
  if (from === "maybeBox") return data.maybeBoxes[id]?.letGoPlan ?? null;
  if (from === "pause") return data.pauses[id]?.letGoPlan ?? null;
  return (partOf(data, id)?.part ?? { plan: data.sorts[id]?.letGoPlan }).plan ?? null;
}

function withPlan(data: Data, { from, id }: LeavingRef, plan: LeavingPlan | null, now: Ms) {
  if (from === "pause") {
    const pause = data.pauses[id];
    return pause
      ? [put("pauses", { ...pause, ...keepDay(pause), letGoPlan: plan, updatedAt: now })]
      : [];
  }
  if (from === "sort") {
    const it = partOf(data, id);
    if (it) {
      const alsoLeaves = it.sort.alsoLeaves!.map((part, n) =>
        n === it.n ? { ...part, plan } : part,
      );
      return [put("sorts", { ...it.sort, alsoLeaves, updatedAt: now })];
    }
    const sort = data.sorts[id];
    return sort ? [put("sorts", { ...sort, letGoPlan: plan, updatedAt: now })] : [];
  }
  const box = data.maybeBoxes[id];
  // A box without a plan any more is one they kept.
  const outcome: MaybeBox["outcome"] = plan ? "letGo" : "keptSome";
  return box ? [put("maybeBoxes", { ...box, letGoPlan: plan, outcome, updatedAt: now })] : [];
}

/**
 * "Are the jars gone?" They can still keep them, and then nobody asks again. "Not today" is said as
 * well of what has a later day, when the last one to return it is near: that day stays.
 */
export function answerLeaving(
  data: Data,
  ref: LeavingRef,
  answer: LeavingAnswer,
  now: Ms,
): Change[] {
  const plan = leavingPlanOf(data, ref);
  const today = journalDateFor(now);
  if (!plan) return [];
  if (answer === "left") return leftOnDay(data, ref, today, now);
  const tomorrow = addDays(today, 1);
  const when = plan.when > tomorrow ? plan.when : tomorrow;
  const later = { ...plan, when, notToday: today, ...readLate(plan, today) };
  return withPlan(data, ref, answer === "kept" ? null : later, now);
}
/** An answer to a page that said the last day has passed. It isn't said again. */
const readLate = (plan: LeavingPlan, today: DateKey) =>
  lastDayGone(plan, today) ? { lateSaid: true } : null;

/** It is gone, and it left on this day: today, or a day before that (see `leftSince`). */
export function leftOnDay(data: Data, ref: LeavingRef, day: DateKey, now: Ms): Change[] {
  const plan = leavingPlanOf(data, ref);
  const today = journalDateFor(now);
  if (!plan) return [];
  return withPlan(data, ref, { ...plan, done: true, leftOn: day > today ? today : day }, now);
}

/**
 * Another day, today at the earliest. It goes out and is asked about on that one. With a later day
 * they have answered for today, like with "Not today", and nothing says the same thing again.
 */
export function moveLeaving(data: Data, ref: LeavingRef, when: DateKey, now: Ms): Change[] {
  const plan = leavingPlanOf(data, ref);
  const today = journalDateFor(now);
  if (!plan) return [];
  const { notToday: _said, ...rest } = plan;
  const day = when < today ? today : when;
  const said = day > today ? { notToday: today } : null;
  return withPlan(data, ref, { ...rest, when: day, ...said, ...readLate(plan, today) }, now);
}

/** Nothing is sold by tonight. A guess, and the same week as on the page of a plan. */
const SELL_DAYS = 7;

/**
 * It leaves another way than they had planned: the last day to return it has passed, or nobody
 * bought it. A day still to come stays. Otherwise that is tomorrow, and for something to sell a week
 * from now. They have answered for today, as with `moveLeaving`.
 */
export function leaveAnotherWay(
  data: Data,
  ref: LeavingRef,
  { way, backBy = null }: { way: WayOut; backBy?: DateKey | null },
  now: Ms,
): Change[] {
  const plan = leavingPlanOf(data, ref);
  // What makes room for something else goes some way that nobody asks about.
  if (!plan?.way || plan.done) return [];
  const today = journalDateFor(now);
  const soon = addDays(today, way === "sell" ? SELL_DAYS : 1);
  const when = plan.when > today ? plan.when : soon;
  const next = backByDay({ way, when, done: false }, way === "return" ? backBy : null);
  return withPlan(data, ref, next.when > today ? { ...next, notToday: today } : next, now);
}

/** The last day it can go back, said or put right after the plan was made. Null takes it off. */
export function sayLastDay(data: Data, ref: LeavingRef, backBy: DateKey | null, now: Ms): Change[] {
  const plan = leavingPlanOf(data, ref);
  if (plan?.way !== "return" || plan.done) return [];
  const { lateSaid: _read, notToday, ...rest } = plan;
  // "Not today" was about a day like any other, and today is the last one.
  const said = notToday && backBy !== journalDateFor(now) ? { notToday } : null;
  return withPlan(data, ref, backByDay({ ...rest, ...said }, backBy), now);
}

/** Takes the last answer back. `before` is the plan as it was; whatever else has changed since stays. */
export const undoLeaving = (
  data: Data,
  ref: LeavingRef,
  before: LeavingPlan | null,
  now: Ms,
): Change[] => withPlan(data, ref, before, now);

/**
 * It hasn't left after all, or it doesn't stay: the thing waits again as it did. For a line that is
 * taken off the look-back, and for "They're gone" that was a slip. `before` is the plan as it was,
 * where that is known. Without it, everything but the answer stays, its day too, so one whose day
 * has gone by is asked about again. Nothing changes where there is no answer to take back.
 */
export function unanswerLeaving(
  data: Data,
  ref: LeavingRef,
  before: LeavingPlan | null | undefined,
  now: Ms,
): Change[] {
  const is = leavingPlanOf(data, ref);
  const was = before ?? is;
  if (!was || (is && !is.done)) return [];
  const { leftOn: _left, ...waits } = was;
  return withPlan(data, ref, { ...waits, done: false }, now);
}

/** The first day it can have left on: the one they made the plan. Null when there is no such record. */
export function leftSince(data: Data, { from, id }: LeavingRef): DateKey | null {
  if (from === "pause") return data.pauses[id]?.journalDate ?? null;
  if (from === "sort") return (partOf(data, id)?.sort ?? data.sorts[id])?.journalDate ?? null;
  const box = data.maybeBoxes[id];
  return box ? (box.revisitedAt ? journalDateFor(box.revisitedAt) : box.journalDate) : null;
}

/**
 * Whether "They're gone" is followed by "Which day?". Not on the evening of its day, and not while
 * today is the only day it can have been.
 */
export function asksWhichDay(data: Data, ref: LeavingRef, now: Ms): boolean {
  const today = journalDateFor(now);
  const since = leftSince(data, ref);
  return leavingPlanOf(data, ref)?.when !== today && since !== null && since < today;
}

/**
 * The day something left, for the look-back of that day. Null until they say that it has. `changedAt`
 * stands in for `leftOn` in a record from before that was kept.
 */
export const leftHomeOn = ({ done, leftOn }: LeavingPlan, changedAt: Ms): DateKey | null =>
  done ? (leftOn ?? journalDateFor(changedAt)) : null;
