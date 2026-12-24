/**
 * What is on its way out: a let-go pile, or a Maybe box they decided to let go. Both leave some way,
 * on a day they picked, and both are asked about until they really have. A pile by the door has a
 * way of coming back in.
 *
 * This is the one place that says what is asked, and when. Today, the look-back and the box's own
 * page all read it here.
 */
import { list, put } from "../data";
import { keepDay } from "../pause/decided";
import { addDays, daysBetween, journalDateFor } from "../time";
import { isEvening } from "../today/evening";
import type { Change, Data, DateKey, Id, LeavingPlan, MaybeBox, Ms } from "../types";

/** Which record holds the plan. */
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
}

/** Everything with a plan that hasn't left yet, the first to go first. */
export function stillLeaving(data: Data): Leaving[] {
  const piles = list(data, "sorts").flatMap(({ id, area, letGoWhat = "", letGoPlan: plan }) =>
    plan && !plan.done ? [{ from: "sort" as const, id, what: letGoWhat, name: area, plan }] : [],
  );
  const boxes = list(data, "maybeBoxes").flatMap(({ id, label, letGoPlan: plan }) =>
    plan && !plan.done ? [{ from: "maybeBox" as const, id, what: "", name: label, plan }] : [],
  );
  // What would have to leave first, so that a thing they took home has a spot.
  const makeRoom = list(data, "pauses").flatMap(({ id, letGoWhat = "", letGoPlan: plan }) =>
    plan && !plan.done ? [{ from: "pause" as const, id, what: letGoWhat, name: "", plan }] : [],
  );
  return [...piles, ...boxes, ...makeRoom].sort((a, b) => daysBetween(b.plan.when, a.plan.when));
}

/**
 * The day since when "Has it left?" is being asked, or null while it isn't. Never before the evening
 * of the day they picked: they may not have stood up yet. Then every day until there is an answer,
 * and Today keeps it on a quiet row. "Not today" means tomorrow, morning included.
 */
export function askedSince(plan: LeavingPlan, today: DateKey, evening: boolean): DateKey | null {
  const days = daysBetween(plan.when, today);
  if (plan.done || days < 0 || plan.notToday === today) return null;
  if (days === 0) return evening || plan.notToday ? today : null;
  return plan.when;
}

/** What "Has it left?" is asked about now. `since` says how fresh the question is. */
export function leavingToAsk(data: Data, now: Ms): (Leaving & { since: DateKey })[] {
  const today = journalDateFor(now);
  const evening = isEvening(data, now);
  return stillLeaving(data).flatMap((leaving) => {
    const since = askedSince(leaving.plan, today, evening);
    return since ? [{ ...leaving, since }] : [];
  });
}

export type LeavingAnswer = "left" | "tomorrow" | "kept";

const HOLDS = { sort: "sorts", maybeBox: "maybeBoxes", pause: "pauses" } as const;
/** The plan as it is now. */
export const leavingPlanOf = (data: Data, { from, id }: LeavingRef): LeavingPlan | null =>
  data[HOLDS[from]][id]?.letGoPlan ?? null;

function withPlan(data: Data, { from, id }: LeavingRef, plan: LeavingPlan | null, now: Ms) {
  const sort = data.sorts[id];
  const box = data.maybeBoxes[id];
  const pause = data.pauses[id];
  if (from === "pause")
    return pause
      ? [put("pauses", { ...pause, ...keepDay(pause), letGoPlan: plan, updatedAt: now })]
      : [];
  if (from === "sort")
    return sort ? [put("sorts", { ...sort, letGoPlan: plan, updatedAt: now })] : [];
  // A box without a plan any more is one they kept.
  const outcome: MaybeBox["outcome"] = plan ? "letGo" : "keptSome";
  return box ? [put("maybeBoxes", { ...box, letGoPlan: plan, outcome, updatedAt: now })] : [];
}

/** "Has it left?" They can still keep it, and then nobody asks again. */
export function answerLeaving(
  data: Data,
  ref: LeavingRef,
  answer: LeavingAnswer,
  now: Ms,
): Change[] {
  const plan = leavingPlanOf(data, ref);
  if (!plan) return [];
  const today = journalDateFor(now);
  const next = {
    left: { ...plan, done: true, leftOn: today },
    tomorrow: { ...plan, when: addDays(today, 1), notToday: today },
    kept: null,
  }[answer];
  return withPlan(data, ref, next, now);
}

/** Another day, today at the earliest. It goes out and is asked about on that one. */
export function moveLeaving(data: Data, ref: LeavingRef, when: DateKey, now: Ms): Change[] {
  const plan = leavingPlanOf(data, ref);
  const today = journalDateFor(now);
  if (!plan) return [];
  const { notToday: _said, ...rest } = plan;
  return withPlan(data, ref, { ...rest, when: when < today ? today : when }, now);
}

/** Takes the last answer back. `before` is the plan as it was; whatever else has changed since stays. */
export const undoLeaving = (
  data: Data,
  ref: LeavingRef,
  before: LeavingPlan | null,
  now: Ms,
): Change[] => withPlan(data, ref, before, now);

/**
 * The day something left, for the look-back of that day. `decidedOn` is the day of the sort, or of
 * the look into the box: a plan for that same day counts as gone, and the page says to take it off
 * the list if it isn't. `changedAt` stands in for `leftOn` in a record from before that was kept.
 */
export function leftHomeOn(plan: LeavingPlan, decidedOn: DateKey, changedAt: Ms): DateKey | null {
  if (plan.done) return plan.leftOn ?? journalDateFor(changedAt);
  return plan.when === decidedOn ? decidedOn : null;
}
