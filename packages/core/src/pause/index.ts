/**
 * The Pause (S3): a few quiet steps between wanting a thing and bringing it home. A draft goes in,
 * a new draft comes out; nothing is stored until `savePause`. The screen reads `pauseStep`, shows
 * it, edits plain fields with `{ ...draft, item: "lamp" }`, and moves with the functions below.
 *
 * Leaving it, waiting and taking it are saved by the same code and earn the same (I1, X3).
 */
import { applyChanges, list, makeId, put } from "../data";
import { rewardPractice } from "../glade";
import { canAskOn } from "../maybe";
import { rankReframes } from "../reframes";
import type { ReframeCard } from "../reframes";
import { addDays, journalDateFor } from "../time";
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
import { goBack, goNext, goTo, progressOf, stepOf } from "./trail";
import type { Trail } from "./trail";

/**
 * "quick" is for someone in the shop with one free hand. "full" thinks it through. "trip" is
 * practice: go, look, leave empty-handed (F10).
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
    trail: [length === "trip" ? "trip" : "item"],
    item: prefill.item ?? "",
    photoId: prefill.photoId ?? null,
    place: prefill.place ?? null,
    route: prefill.route ?? null,
    price: prefill.price ?? null,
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

export function pauseSteps(draft: PauseDraft): PauseStep[] {
  if (draft.length === "trip") return ["trip", "urge", "ride", "urgeAgain", "choice", "done"];
  if (draft.length === "quick") return ["item", "spot", "choice", "done"];
  // With every question skipped there are no answers to add up, so nothing is said about them.
  const told = draft.verdict !== null || Object.keys(answersOf(draft)).length > 0;
  const asked: PauseStep[] = ["item", "spot", "questions", ...(told ? ["verdict" as const] : [])];
  // A needed thing needs no talking out of.
  if (verdictOf(draft) === "needed") return [...asked, "choice", "done"];
  const calm = draft.urgeBefore !== null && draft.urgeBefore < RIDE_FROM;
  const ride: PauseStep[] = calm ? [] : ["ride", "urgeAgain"];
  return [...asked, "urge", "reframes", ...ride, "choice", "done"];
}

export const pauseStep = (draft: PauseDraft): PauseStep => stepOf(draft.trail);
export const pauseProgress = (draft: PauseDraft): number =>
  progressOf(pauseSteps(draft), draft.trail);

/** Every question can be skipped. The one thing a Pause needs is the choice at the end. */
export function canContinuePause(
  draft: PauseDraft,
  today: DateKey,
  step: PauseStep = pauseStep(draft),
): boolean {
  if (step !== "choice") return true;
  return draft.outcome === "waiting" ? canAskOn(draft.waitUntil, today) : draft.outcome !== null;
}

export const pauseNext = (draft: PauseDraft): PauseDraft => ({
  ...draft,
  trail: goNext(pauseSteps(draft), draft.trail),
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

export function waitDates(today: DateKey): { tomorrow: DateKey; week: DateKey } {
  return { tomorrow: addDays(today, 1), week: addDays(today, 7) };
}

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
  | "notGoal";

type Reasons = Partial<Record<PauseAnswer, VerdictReason>>;
const FOR: Partial<Record<PauseQuestionId, Reasons>> = {
  useSoon: { yes: "useSoon" },
  whereLive: { yes: "hasSpot" },
  alreadyHave: { no: "noneLikeIt" },
  helpsGoal: { yes: "helpsGoal" },
};
// "I can't get it later" is left out on purpose: that is what a pull feels like, not a need.
const AGAINST: Partial<Record<PauseQuestionId, Reasons>> = {
  alreadyHave: { yes: "haveOne" },
  useSoon: { no: "notSoon" },
  whereLive: { no: "noSpot" },
  getLater: { yes: "canGetLater" },
  helpsGoal: { no: "notGoal" },
};

/**
 * A suggestion, always theirs to change. Needed: there is a use for it soon, a place for it, and
 * they haven't said there is one like it at home. Not needed: two or more answers point away from it. Otherwise, in
 * between. Unsure and skipped answers count for neither side. The numbers are guesses, not tested.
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
  if (yes.includes("useSoon") && yes.includes("hasSpot") && !no.includes("haveOne"))
    return { verdict: "needed", reasons: yes };
  if (no.length >= 2) return { verdict: "notNeeded", reasons: no };
  return { verdict: "between", reasons: [...yes, ...no] };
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

/** "$1,250.50" to 1250.5. Null for anything that is not a price, "12,50" included. */
export function parsePrice(text: string): number | null {
  const plain = text.replace(/[$\s]/g, "").replace(/,(?=\d{3}(\D|$))/g, "");
  return /^(\d{1,7}(\.\d{0,2})?|\.\d{1,2})$/.test(plain) ? Number(plain) : null;
}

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
  return [put("pauses", { ...pause, waitResult: result, updatedAt: now })];
}

/** Still not sure: ask again on another day. */
export function waitLonger(data: Data, id: Id, until: DateKey, now: Ms): Change[] {
  const pause = data.pauses[id];
  if (pause?.outcome !== "waiting") return [];
  return [put("pauses", { ...pause, waitUntil: until, waitResult: null, updatedAt: now })];
}
