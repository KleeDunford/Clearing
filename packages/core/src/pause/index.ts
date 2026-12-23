/**
 * The Pause (S3): a few quiet steps between wanting a thing and bringing it home. A draft goes in,
 * a new draft comes out; nothing is stored until `savePause`. The screen reads `pauseStep`, shows
 * it, edits plain fields with `{ ...draft, item: "lamp" }`, and moves with the functions below.
 *
 * Leaving it, waiting and taking it are saved by the same code and earn the same (I1, X3).
 */
import { applyChanges, list, makeId, put } from "../data";
import { rewardPractice } from "../glade";
import { rankReframes } from "../reframes";
import type { ReframeCard } from "../reframes";
import { addDays, isDateKey, journalDateFor } from "../time";
import type {
  Change,
  Data,
  DateKey,
  Id,
  Ms,
  PauseAnswer,
  PauseOutcome,
  PauseQuestionId,
  PauseRecord,
  PauseVerdict,
  Place,
  Route,
} from "../types";
import { goBack, goNext, goTo, stepOf } from "./trail";
import type { Trail } from "./trail";

export * from "./decided";
export * from "./ended-up";
export * from "./help";

/**
 * "quick" is for someone at a yard sale with one free hand: one question, and then the choice.
 * What it was is asked afterwards. "full" thinks it through. "trip" is practice: go, look, leave
 * empty-handed (F10).
 */
export type PauseLength = "quick" | "full" | "trip";

export type PauseStep =
  | "item"
  /** Where exactly it would live. Also answers the "whereLive" question. */
  | "spot"
  | "questions"
  | "verdict"
  /** Trips only: where to go, and what to do there. */
  | "trip"
  /** How strong the pull is, and what kind of pull. */
  | "urge"
  | "reframes"
  /** Sit with the pull. No clock: the person says when they are ready. */
  | "ride"
  | "urgeAgain"
  | "choice"
  | "done";

export interface PauseDraft extends Pick<
  PauseRecord,
  | "item"
  | "photoId"
  | "price"
  | "answers"
  | "homeSpot"
  | "beliefs"
  | "feeling"
  | "reframesSeen"
  | "reframeHelped"
  | "urgeBefore"
  | "urgeAfter"
  | "messageToSelf"
  | "waitUntil"
> {
  id: Id;
  startedAt: Ms;
  length: PauseLength;
  trail: Trail<PauseStep>;
  /** What is in the price box. It can't be read as a price while `priceUnclear`. */
  priceTyped?: string;
  /** Null until they say. */
  place: Place | null;
  /** Null means "work it out from the place". */
  route: Route | null;
  /** Null means "the suggestion is fine". */
  verdict: PauseVerdict | null;
  outcome: PauseOutcome | null;
}

/** What the app already knows: from Today, the course, or a thing they waited on. */
export type PausePrefill = Partial<
  Pick<PauseDraft, "length" | "item" | "photoId" | "place" | "route" | "price" | "homeSpot">
>;

export function newPauseDraft(now: Ms, entropy: string, prefill: PausePrefill = {}): PauseDraft {
  const length = prefill.length ?? "quick";
  return {
    id: makeId(now, entropy),
    startedAt: now,
    length,
    trail: [({ quick: "spot", full: "item", trip: "trip" } as const)[length]],
    item: prefill.item ?? "",
    photoId: prefill.photoId ?? null,
    place: prefill.place ?? null,
    route: prefill.route ?? null,
    price: prefill.price ?? null,
    priceTyped: "",
    homeSpot: prefill.homeSpot ?? "",
    answers: {},
    verdict: null,
    urgeBefore: null,
    beliefs: [],
    feeling: null,
    reframesSeen: [],
    reframeHelped: null,
    urgeAfter: null,
    messageToSelf: "",
    outcome: null,
    waitUntil: null,
  };
}

/* ------------------------------------------------------------------- the flow */

/** Below this pull there is nothing much to ride out. A guess, not tested. */
export const RIDE_FROM = 3;

const ENOUGH_ANSWERS = 2;
/** "Not sure" is a fine answer, and nothing to add up. */
const clearAnswers = (draft: PauseDraft) =>
  Object.values(answersOf(draft)).filter((a) => a !== "unsure").length;

export function pauseSteps(draft: PauseDraft): PauseStep[] {
  if (draft.length === "trip") return ["trip", "urge", "ride", "urgeAgain", "choice", "done"];
  if (draft.length === "quick") return ["spot", "choice", "done"];
  // One answer adds up to nothing, so with fewer than two nothing is said about them.
  const told = draft.verdict !== null || clearAnswers(draft) >= ENOUGH_ANSWERS;
  const asked: PauseStep[] = ["item", "spot", "questions", ...(told ? ["verdict" as const] : [])];
  // A needed thing needs no talking out of.
  if (verdictOf(draft) === "needed") return [...asked, "choice", "done"];
  const calm = draft.urgeBefore !== null && draft.urgeBefore < RIDE_FROM;
  const ride: PauseStep[] = calm ? [] : ["ride", "urgeAgain"];
  return [...asked, "urge", "reframes", ...ride, "choice", "done"];
}

export const pauseStep = (draft: PauseDraft): PauseStep => stepOf(draft.trail);

/**
 * Where they are, for the bar: how many steps they have been through, and how many that makes with
 * the ones still ahead. So it never goes back when a quick Pause opens up into the full one, or
 * when an answer adds a step.
 */
export function pauseProgress(draft: PauseDraft): { at: number; of: number } {
  const here = pauseStep(draft);
  // The verdict may still come. Counted from the start, it can't push the end further away.
  const mayBeTold = here === "item" || here === "spot" || here === "questions";
  const steps = pauseSteps(
    draft.length === "full" && mayBeTold && !draft.verdict
      ? { ...draft, verdict: "between" }
      : draft,
  );
  const at = draft.trail.filter((s) => s !== "done").length;
  const ahead = steps
    .slice(steps.indexOf(here) + 1)
    .filter((s) => s !== "done" && !draft.trail.includes(s));
  return { at, of: at + ahead.length };
}

/** Every question can be skipped. The one thing a Pause needs is the choice at the end. */
export function canContinuePause(
  draft: PauseDraft,
  today: DateKey,
  step: PauseStep = pauseStep(draft),
): boolean {
  if (step !== "choice") return true;
  return draft.outcome === "waiting"
    ? canWaitUntil(draft.waitUntil, today)
    : draft.outcome !== null;
}

/** Past the steps they have been through already: the quick Pause asks about the spot first. */
export const pauseNext = (draft: PauseDraft): PauseDraft => ({
  ...draft,
  trail: goNext(
    pauseSteps(draft).filter((s) => s === pauseStep(draft) || !draft.trail.includes(s)),
    draft.trail,
  ),
});
export const pauseBack = (draft: PauseDraft): PauseDraft => ({
  ...draft,
  trail: goBack(pauseSteps(draft), draft.trail),
});
/** "I've decided", from any step. */
export const pauseToChoice = (draft: PauseDraft): PauseDraft => ({
  ...draft,
  trail: goTo(draft.trail, "choice"),
});

/** From quick to full, keeping every answer. From the choice, it opens the first step not yet seen. */
export function pauseInFull(draft: PauseDraft): PauseDraft {
  if (draft.length !== "quick") return draft;
  const full: PauseDraft = { ...draft, length: "full" };
  if (pauseStep(draft) !== "choice") return full;
  const trail = goBack(pauseSteps(draft), draft.trail);
  const unseen = pauseSteps(full).find((s) => !trail.includes(s));
  return { ...full, trail: goTo(trail, unseen ?? "choice") };
}

/** On a trip there is nothing to wait for: it ends with empty hands or with something in them. */
export function pauseChoices(draft: PauseDraft): PauseOutcome[] {
  return draft.length === "trip" ? ["left", "took"] : ["left", "waiting", "took"];
}

/* ---------------------------------------------------------------------- waiting */

export type WaitDay = "today" | "tomorrow" | "week";
export function waitDates(today: DateKey): Record<WaitDay, DateKey> {
  return { today, tomorrow: addDays(today, 1), week: addDays(today, 7) };
}

/** What is out on the curb or at a yard sale today is somebody else's, or gone, tomorrow. */
const PASSING: readonly Place[] = ["curbside", "freeTable", "thrift"];

/**
 * The days to offer for a thing in this place, and the one to suggest. Where it may be gone, or
 * nobody has said where they are, none is suggested and there is "later today" as well.
 */
export function waitingAt(place: Place | null): {
  days: WaitDay[];
  suggested: WaitDay | null;
  mayBeGone: boolean;
} {
  if (place && PASSING.includes(place))
    return { days: ["today", "tomorrow"], suggested: null, mayBeGone: true };
  if (!place || place === "other")
    return { days: ["today", "tomorrow", "week"], suggested: null, mayBeGone: true };
  return { days: ["tomorrow", "week"], suggested: "tomorrow", mayBeGone: false };
}

/** Today will do: it is then on Today until they decide. */
export const canWaitUntil = (date: DateKey | null, today: DateKey): date is DateKey =>
  isDateKey(date) && date >= today;

/* ---------------------------------------------------------- what the app works out */

const ROUTE_FOR: Record<Place, Route> = {
  shop: "bought",
  online: "bought",
  thrift: "bought",
  curbside: "found",
  freeTable: "free",
  person: "gift",
  home: "bought",
  other: "bought",
};
/** A store means bought and a curb means found. These don't say (online has giveaways), so ask. */
export const asksRoute = (draft: Pick<PauseDraft, "place">): boolean =>
  draft.place === "online" || draft.place === "home" || draft.place === "other";
/** How it would come in. Their answer, unless they have since picked a place that settles it. */
export const routeOf = ({ place, route }: Pick<PauseDraft, "place" | "route">): Route =>
  (place === null || asksRoute({ place }) ? route : null) ?? ROUTE_FOR[place ?? "other"];

/** The spot step is the "where would it live" question, so the questions step asks the other four. */
export const PAUSE_QUESTIONS: readonly PauseQuestionId[] = [
  "alreadyHave",
  "useSoon",
  "getLater",
  "helpsGoal",
];

/** The answers, with "where would it live" filled in when they named a spot. */
export function answersOf(
  draft: Pick<PauseDraft, "answers" | "homeSpot">,
): Partial<Record<PauseQuestionId, PauseAnswer>> {
  if (draft.answers.whereLive || !draft.homeSpot.trim()) return draft.answers;
  return { ...draft.answers, whereLive: "yes" };
}

export type VerdictReason =
  | "useSoon"
  | "hasSpot"
  | "noneLikeIt"
  | "helpsGoal"
  | "haveOne"
  | "notSoon"
  | "noSpot"
  | "canGetLater"
  | "cantGetLater"
  | "notGoal";

type Reasons = Partial<Record<PauseAnswer, VerdictReason>>;
const FOR: Partial<Record<PauseQuestionId, Reasons>> = {
  useSoon: { yes: "useSoon" },
  whereLive: { yes: "hasSpot" },
  alreadyHave: { no: "noneLikeIt" },
  helpsGoal: { yes: "helpsGoal" },
};
const AGAINST: Partial<Record<PauseQuestionId, Reasons>> = {
  alreadyHave: { yes: "haveOne" },
  useSoon: { no: "notSoon" },
  whereLive: { no: "noSpot" },
  getLater: { yes: "canGetLater" },
  helpsGoal: { no: "notGoal" },
};
/** Said back like the others and counted for neither side: a pull feels like that, need or not. */
const NEITHER: typeof FOR = { getLater: { no: "cantGetLater" } };

/**
 * A suggestion, always theirs to change. Needed: there is a use for it soon, a place for it, and
 * they haven't said there is one like it at home. Not needed: two or more answers point away from it. Otherwise, in
 * between. Unsure and skipped answers count for neither side. The numbers are guesses, not tested.
 *
 * `reasons` is everything they answered, the ones that point the other way too.
 */
export function suggestVerdict(answers: Partial<Record<PauseQuestionId, PauseAnswer>>): {
  verdict: PauseVerdict;
  reasons: VerdictReason[];
} {
  const codes = (table: typeof FOR) =>
    (Object.keys(table) as PauseQuestionId[]).flatMap((q) => {
      const answer = answers[q];
      const reason = answer && table[q]?.[answer];
      return reason ? [reason] : [];
    });
  const yes = codes(FOR);
  const no = codes(AGAINST);
  const reasons = [...yes, ...no, ...codes(NEITHER)];
  if (yes.includes("useSoon") && yes.includes("hasSpot") && !no.includes("haveOne"))
    return { verdict: "needed", reasons };
  return { verdict: no.length >= 2 ? "notNeeded" : "between", reasons };
}

/** Theirs if they changed it, otherwise the suggestion. */
export const verdictOf = (draft: PauseDraft): PauseVerdict =>
  draft.verdict ?? suggestVerdict(answersOf(draft)).verdict;

/**
 * Thoughts that fit this thing and this person, best first: show two or three. The order holds
 * until the Pause is saved. `exclude` is what they have seen, for "show me different ones".
 */
export function pauseReframes(
  cards: readonly ReframeCard[],
  data: Data,
  draft: PauseDraft,
  exclude: readonly Id[] = [],
): ReframeCard[] {
  return rankReframes(cards, data, {
    moment: "pause",
    beliefs: draft.beliefs,
    route: routeOf(draft),
    reasons: suggestVerdict(answersOf(draft)).reasons,
    exclude,
  });
}

/* -------------------------------------------------------------------- saving */

/**
 * Writes the record and whatever the practice earned. Saving the same draft again corrects the
 * same record: it never makes a second one. With no choice made there is nothing to save.
 */
export function savePause(data: Data, draft: PauseDraft, now: Ms): Change[] {
  if (!draft.outcome) return [];
  const before = data.pauses[draft.id];
  const suggested = suggestVerdict(answersOf(draft)).verdict;
  const waiting = draft.outcome === "waiting";
  const record: PauseRecord = {
    id: draft.id,
    createdAt: before?.createdAt ?? now,
    updatedAt: now,
    journalDate: before?.journalDate ?? journalDateFor(now),
    item: draft.item.trim(),
    photoId: draft.photoId,
    place: draft.place ?? "other",
    route: routeOf(draft),
    ...(draft.place === null ? { placeSkipped: true } : null),
    price: draft.price,
    answers: answersOf(draft),
    homeSpot: draft.homeSpot.trim(),
    // A suggestion they never saw is not a verdict.
    verdict: draft.verdict ?? (draft.trail.includes("verdict") ? suggested : null),
    verdictChanged: draft.verdict !== null && draft.verdict !== suggested,
    beliefs: draft.beliefs,
    feeling: draft.feeling,
    reframesSeen: draft.reframesSeen,
    reframeHelped: draft.reframeHelped,
    urgeBefore: draft.urgeBefore,
    urgeAfter: draft.urgeAfter,
    messageToSelf: draft.messageToSelf.trim(),
    outcome: draft.outcome,
    waitUntil: waiting ? draft.waitUntil : null,
    waitResult: waiting ? (before?.waitResult ?? null) : null,
    practiceTrip: draft.length === "trip",
  };
  const saved = [put("pauses", record)];
  return [...saved, ...rewardPractice(applyChanges(data, saved), now)];
}

/**
 * "$1,250.50" to 1250.5, and "about 10 dollars" to 10. Null for anything that has no one price in
 * it: "12,50" and "2 for 5" can be read two ways.
 */
export function parsePrice(text: string): number | null {
  const plain = text.replace(/,(?=\d{3}(\D|$))/g, "");
  const [number, ...others] = plain.match(/\d*\.?\d+(\.\d+)?|\d+\.?/g) ?? [];
  if (!number || others.length) return null;
  return /^(\d{1,7}(\.\d{0,2})?|\.\d{1,2})$/.test(number) ? Number(number) : null;
}
/** Something is in the price box, and no price can be read from it. */
export const priceUnclear = (draft: Pick<PauseDraft, "priceTyped" | "price">): boolean =>
  !!draft.priceTyped?.trim() && parsePrice(draft.priceTyped) === null;

/* ------------------------------------------------------------- the waiting list */

export interface WaitingThing {
  pause: PauseRecord;
  due: boolean;
}

/** Things they chose to wait on and have not decided since. Due ones first, then by date. */
export function waitingList(data: Data, today: DateKey): WaitingThing[] {
  const until = (p: PauseRecord) => p.waitUntil ?? "";
  return list(data, "pauses")
    .filter((p) => p.outcome === "waiting" && p.waitResult === null)
    .sort((a, b) => (until(a) < until(b) ? -1 : until(a) > until(b) ? 1 : 0))
    .map((pause) => ({ pause, due: until(pause) <= today }));
}

/**
 * What they decided in the end. Leaving it and getting it are the same kind of answer. `updatedAt`
 * is then the day it was decided, so giving the same answer twice changes nothing.
 */
export function resolveWaiting(data: Data, id: Id, result: "left" | "took", now: Ms): Change[] {
  const pause = data.pauses[id];
  if (pause?.outcome !== "waiting" || pause.waitResult === result) return [];
  const { decidedOn: _, ...rest } = pause;
  return [put("pauses", { ...rest, waitResult: result, updatedAt: now })];
}

/** Still not sure: ask again on another day. */
export function waitLonger(data: Data, id: Id, until: DateKey, now: Ms): Change[] {
  const pause = data.pauses[id];
  if (pause?.outcome !== "waiting") return [];
  return [put("pauses", { ...pause, waitUntil: until, waitResult: null, updatedAt: now })];
}
