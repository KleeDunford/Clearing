/**
 * The Sort session (S4): a short, bounded practice at letting go. The person guesses how hard it
 * will be, sorts, and says how it was. The gap between the two is theirs to see (F11).
 *
 * The shortest way through is where, guess, sort, how it was, done. Stopping early, letting
 * nothing go and letting a lot go are all saved the same way and earn the same (I4).
 */
import { applyChanges, list, makeId, put, remove } from "../data";
import { rewardPractice } from "../glade";
import { canAskOn, createMaybeBox, maybeRevisitDate } from "../maybe";
import { goBack, goNext, goTo, progressOf, stepOf } from "../pause/trail";
import type { Trail } from "../pause/trail";
import { rankReframes } from "../reframes";
import type { ReframeCard } from "../reframes";
import { roomInFocus } from "../rooms";
import { addDays, isDateKey, journalDateFor, MINUTE_MS } from "../time";
import type {
  Belief,
  Change,
  Data,
  DateKey,
  Id,
  MaybeBox,
  Ms,
  Rating10,
  SortCategory,
  SortSession,
  WayOut,
} from "../types";
import { suggestSession } from "./suggest";
import { NEW_TIMER, sortedFor, startTimer, stopTimer } from "./timer";
import type { SortTimer } from "./timer";

export * from "./suggest";
export * from "./timer";

export type SortStep =
  | "area"
  | "guess"
  | "sorting"
  /** How it was: the hardest moment, how it is now, and which piles there are. */
  | "after"
  /** What was hardest, what was easier. */
  | "notes"
  /** Where the let-go pile goes, and when. Shown when there is one. */
  | "plan"
  /** The Maybe box's name and date. Shown when there is one. */
  | "maybe"
  | "done";

/** Which piles there were at the end. Which, not how many: nothing here counts things (P12). */
export type SortPile = "keep" | "letGo" | "maybe";

export interface SortDraft {
  id: Id;
  startedAt: Ms;
  trail: Trail<SortStep>;
  area: string;
  roomId: Id | null;
  category: SortCategory;
  minutes: number;
  predicted: Rating10 | null;
  timer: SortTimer;
  peak: Rating10 | null;
  end: Rating10 | null;
  piles: SortPile[];
  beliefs: Belief[];
  hardest: string;
  easier: string;
  reframeHelped: Id | null;
  /** Null until the plan step, and null again if they skip it. */
  plan: { way: WayOut; when: DateKey } | null;
  /** Null until the Maybe step, and null again if they skip it. */
  maybe: Pick<MaybeBox, "label" | "where" | "revisitOn"> | null;
}

export type SortPrefill = Partial<Pick<SortDraft, "area" | "roomId" | "category" | "minutes">>;

/** Starts on the suggested kind and length, and the first one in their first room. All can change. */
export function newSortDraft(
  data: Data,
  now: Ms,
  entropy: string,
  prefill: SortPrefill = {},
): SortDraft {
  const { category, minutes } = suggestSession(data, now);
  const sorted = list(data, "sorts").some((s) => !s.firstTry);
  return {
    id: makeId(now, entropy),
    startedAt: now,
    trail: ["area"],
    area: prefill.area ?? "",
    roomId: prefill.roomId ?? (sorted ? null : (roomInFocus(data)?.id ?? null)),
    category: prefill.category ?? category,
    minutes: prefill.minutes ?? minutes,
    predicted: null,
    timer: NEW_TIMER,
    peak: null,
    end: null,
    piles: [],
    beliefs: [],
    hardest: "",
    easier: "",
    reframeHelped: null,
    plan: null,
    maybe: null,
  };
}

/* ------------------------------------------------------------------- the flow */

export function sortSteps(draft: SortDraft): SortStep[] {
  return [
    "area",
    "guess",
    "sorting",
    "after",
    "notes",
    ...(draft.piles.includes("letGo") ? (["plan"] as const) : []),
    ...(draft.piles.includes("maybe") ? (["maybe"] as const) : []),
    "done",
  ];
}

export const sortStep = (draft: SortDraft): SortStep => stepOf(draft.trail);
/** Out of every step there could be, so naming a pile never moves it backward. */
export const sortProgress = (draft: SortDraft): number =>
  progressOf(sortSteps({ ...draft, piles: ["letGo", "maybe"] }), draft.trail);

/** Every step can be skipped. A plan or a Maybe box, once begun, needs a real date. */
export function canContinueSort(
  draft: SortDraft,
  today: DateKey,
  step: SortStep = sortStep(draft),
): boolean {
  if (step === "plan") return !draft.plan || isDateKey(draft.plan.when);
  if (step === "maybe") return !draft.maybe || canAskOn(draft.maybe.revisitOn, today);
  return true;
}

/** Arriving somewhere: the timer runs while they sort, and the last steps come filled in. */
function arrive(draft: SortDraft, trail: Trail<SortStep>, now: Ms): SortDraft {
  const step = stepOf(trail);
  const today = journalDateFor(now);
  let { plan, maybe } = draft;
  if (step === "plan") {
    plan ??= defaultPlan(draft.category, today);
    // Picked on an earlier day and never saved: a pile can't leave yesterday.
    if (plan.when < today) plan = { ...plan, when: today };
  }
  if (step === "maybe") {
    maybe ??= { label: draft.area.trim(), where: "", revisitOn: maybeRevisitDate(today) };
    if (!canAskOn(maybe.revisitOn, today)) maybe = { ...maybe, revisitOn: maybeRevisitDate(today) };
  }
  const timer = step === "sorting" ? startTimer(draft.timer, now) : stopTimer(draft.timer, now);
  return { ...draft, trail, timer, plan, maybe };
}

export const sortNext = (draft: SortDraft, now: Ms): SortDraft =>
  arrive(draft, goNext(sortSteps(draft), draft.trail), now);
export const sortBack = (draft: SortDraft, now: Ms): SortDraft =>
  arrive(draft, goBack(sortSteps(draft), draft.trail), now);

/** Going on with one that was put down, maybe days ago: the timer runs again if they were sorting. */
export const sortResume = (draft: SortDraft, now: Ms): SortDraft => arrive(draft, draft.trail, now);

/** Skips the step they are on. A skipped plan or Maybe box is not saved. */
export function sortSkip(draft: SortDraft, now: Ms): SortDraft {
  const step = sortStep(draft);
  return sortNext(
    {
      ...draft,
      plan: step === "plan" ? null : draft.plan,
      maybe: step === "maybe" ? null : draft.maybe,
    },
    now,
  );
}
/** "That's enough for today": from how it was, or any step after it, straight to the end. */
export const sortToEnd = (draft: SortDraft, now: Ms): SortDraft =>
  arrive(draft, goTo(draft.trail, "done"), now);

const WAY_FOR: Partial<Record<SortCategory, WayOut>> = {
  rubbish: "bin",
  expiredFood: "bin",
  packaging: "recycle",
  junkMail: "recycle",
  papers: "recycle",
};
/** Out today is best: a let-go pile that waits by the door tends to come back in. */
export function defaultPlan(category: SortCategory, today: DateKey) {
  return { way: WAY_FOR[category] ?? "donate", when: today };
}
export function planDates(today: DateKey): { today: DateKey; tomorrow: DateKey; week: DateKey } {
  return { today, tomorrow: addDays(today, 1), week: addDays(today, 7) };
}

/** Thoughts for "I'm stuck on one thing", best first. `exclude` is what they have seen already. */
export function sortReframes(
  cards: readonly ReframeCard[],
  data: Data,
  draft: Pick<SortDraft, "category" | "beliefs">,
  exclude: readonly Id[] = [],
): ReframeCard[] {
  const route = draft.category === "gifts" ? "gift" : undefined;
  // Mid-sort, nobody has been asked what makes it hard. With keepsakes it is a fair guess.
  const guess: Belief[] = draft.category === "keepsakes" ? ["memory"] : [];
  const beliefs = draft.beliefs.length ? draft.beliefs : guess;
  const { category } = draft;
  return rankReframes(cards, data, { moment: "sort", beliefs, route, category, exclude });
}

/* -------------------------------------------------------------------- saving */

const maybeIdFor = (sortId: Id): Id => `${sortId}-maybe`;

/**
 * Writes the session, its Maybe box, and whatever the practice earned. Saving the same draft again
 * corrects the same records. A session that ended before any sorting has nothing to save.
 */
export function saveSort(data: Data, draft: SortDraft, now: Ms): Change[] {
  if (draft.predicted === null && !draft.trail.includes("sorting")) return [];
  const before = data.sorts[draft.id];
  const boxId = maybeIdFor(draft.id);
  const box = draft.piles.includes("maybe") ? draft.maybe : null;
  const plan = draft.piles.includes("letGo") ? draft.plan : null;
  const actualSeconds = Math.round(sortedFor(draft.timer, now) / 1000);
  const session: SortSession = {
    id: draft.id,
    createdAt: before?.createdAt ?? now,
    updatedAt: now,
    journalDate: before?.journalDate ?? journalDateFor(now),
    area: draft.area.trim(),
    roomId: draft.roomId,
    category: draft.category,
    plannedMinutes: draft.minutes,
    actualSeconds,
    predicted: draft.predicted,
    // The hardest moment can't have been easier than the end.
    peak:
      draft.peak !== null && draft.end !== null && draft.end > draft.peak ? draft.end : draft.peak,
    end: draft.end,
    counts: null,
    beliefs: draft.beliefs,
    hardest: draft.hardest.trim(),
    easier: draft.easier.trim(),
    reframeHelped: draft.reframeHelped,
    letGoPlan: plan && { ...plan, done: before?.letGoPlan?.done ?? false },
    maybeBoxId: box ? boxId : null,
    stoppedEarly: actualSeconds * 1000 < draft.minutes * MINUTE_MS,
    // The try in the welcome is saved by the welcome.
    firstTry: false,
  };
  const saved: Change[] = [put("sorts", session)];
  if (box) saved.push(...createMaybeBox(data, { ...box, id: boxId, sortId: draft.id }, now));
  else if (data.maybeBoxes[boxId]) saved.push(remove("maybeBoxes", boxId));
  return [...saved, ...rewardPractice(applyChanges(data, saved), now)];
}

/* ------------------------------------------------------------------ afterwards */

export type DiscomfortGap = NonNullable<ReturnType<typeof discomfortGap>>;

/**
 * The guess against what happened. `easierBy` is how far the hardest moment came in under the
 * guess (negative when it was harder), `fellBy` how far it had come down by the end. Null when either is missing.
 */
export function discomfortGap(session: Pick<SortSession, "predicted" | "peak" | "end">) {
  const { predicted, peak, end } = session;
  if (predicted === null || peak === null) return null;
  return {
    predicted,
    peak,
    end,
    easierBy: predicted - peak,
    fellBy: end === null ? null : peak - end,
  };
}
