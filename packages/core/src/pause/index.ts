/**
 * "Something is tempting me" (S3): a few quiet steps between wanting a thing and bringing it home. A
 * draft goes in, a new draft comes out; nothing is stored until `savePause`. The screen reads
 * `pauseStep`, shows it, edits plain fields with `{ ...draft, item: "lamp" }`, and moves with the
 * functions below.
 *
 * Leaving it, waiting and taking it are saved by the same code and earn the same (I1, X3).
 */
import { applyChanges, list, makeId, put } from "../data";
import { rewardPractice } from "../glade";
import { isForAnyone, rankReframes } from "../reframes";
import type { ReframeCard } from "../reframes";
import { journalDateFor } from "../time";
import type {
  Change,
  Data,
  DateKey,
  Id,
  Ms,
  PauseOutcome,
  PauseQuestionId,
  PauseRecord,
  Place,
  Room,
  Route,
} from "../types";
import { addsUp, allAnswered, answersOf, suggestVerdict } from "./answers";
import type { Weighed } from "./answers";
import { isOnline, routeOf } from "./places";
import { goNext, goTo, stepOf } from "./trail";
import type { Trail } from "./trail";
import { canWaitUntil } from "./waiting";

export * from "./answers";
export * from "./decided";
export * from "./help";
export * from "./places";
export * from "./price";
export * from "./room-for-it";
export * from "./rule-offer";
export * from "./waiting";
export * from "./whats-waiting";

/**
 * "quick" is for someone at a yard sale with one free hand: one question, and then the choice.
 * What it was is asked afterwards. "full" is "A few more questions": one on each page, and the
 * answers stand over the choice. "trip" is practice: go, look, leave empty-handed (F10).
 */
export type PauseLength = "quick" | "full" | "trip";

/** The questions of the longer way, each on a page of its own. */
export type PauseAsk =
  | Exclude<PauseQuestionId, "replacesLost">
  /** With more than one room that is for something: the one it would go in. */
  | "whichRoom";

export type PauseStep =
  /** Quick only: where it would live. The one question. */
  | "spot"
  /** What it is, and where they are. */
  | "item"
  | PauseAsk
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
  /** "Think a bit longer", over their own answers: the pull itself, and thoughts about it. */
  talk: boolean;
  trail: Trail<PauseStep>;
  /** What the longer way asks. Settled when it begins, so the count of pages holds. */
  asks: PauseAsk[];
  /** The room it would go in: what they want that room for is on the page that asks if it helps. */
  roomId: Id | null;
  /** What is in the price box. It can't be read as a price while `priceUnclear`. */
  priceTyped?: string;
  /** Null until they say. */
  place: Place | null;
  /** Null means "work it out from the place". */
  route: Route | null;
  outcome: PauseOutcome | null;
  /** For "later today": see `waitingAt`. */
  waitFrom: Ms | null;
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
    talk: false,
    trail: [({ quick: "spot", full: "item", trip: "trip" } as const)[length]],
    asks: length === "full" ? ["whereLive", ...ALWAYS_ASKED] : [],
    roomId: null,
    item: prefill.item ?? "",
    photoId: prefill.photoId ?? null,
    place: prefill.place ?? null,
    route: prefill.route ?? null,
    price: prefill.price ?? null,
    priceTyped: "",
    homeSpot: prefill.homeSpot ?? "",
    answers: {},
    urgeBefore: null,
    beliefs: [],
    feeling: null,
    reframesSeen: [],
    reframeHelped: null,
    urgeAfter: null,
    messageToSelf: "",
    outcome: null,
    waitUntil: null,
    waitFrom: null,
  };
}

/* ------------------------------------------------------------------- the flow */

/** Below this pull there is nothing much to ride out. A guess, not tested. */
export const RIDE_FROM = 3;

/** The third is about money where it costs any: see `asksOf`. */
const ALWAYS_ASKED: readonly PauseAsk[] = ["alreadyHave", "useSoon", "canPay"];

/** The rooms that are for something, in their own words. */
const roomsFor = (data: Data): Room[] =>
  list(data, "rooms").filter((r) => !r.archived && !!r.purpose.trim() && !!r.name.trim());

/** It has a price, or it is where things have one. */
const costs = ({ place, route, price }: PauseDraft): boolean =>
  price !== null ||
  (routeOf({ place, route, price }) === "bought" &&
    (route === "bought" || place === "shop" || place === "online" || place === "thrift"));

/** The same number of questions whatever they say it is. For a free thing it isn't about money. */
const asksOf = (draft: PauseDraft): PauseAsk[] =>
  draft.asks.map((ask) => (ask === "canPay" && !costs(draft) ? "getLater" : ask));

/** The longest way through each part. The count goes by these, so it never grows or shrinks. */
const TRIP: readonly PauseStep[] = ["trip", "urge", "ride", "urgeAgain", "choice"];
const TALK: readonly PauseStep[] = ["urge", "reframes", "ride", "urgeAgain", "choice"];

export function pauseSteps(draft: PauseDraft): PauseStep[] {
  if (draft.length === "trip") return [...TRIP, "done"];
  if (draft.talk) {
    const calm = draft.urgeBefore !== null && draft.urgeBefore < RIDE_FROM;
    return [...TALK.filter((s) => !calm || (s !== "ride" && s !== "urgeAgain")), "done"];
  }
  if (draft.length === "quick") return ["spot", "choice", "done"];
  // No room picked, so there is nothing to ask whether it helps with.
  const asks = asksOf(draft).filter((ask) => ask !== "helpsGoal" || draft.roomId !== null);
  return ["item", ...asks, "choice", "done"];
}

export const pauseStep = (draft: PauseDraft): PauseStep => stepOf(draft.trail);

/**
 * "Step 2 of 6". The total stays what it was when it began: a page can be jumped over, and an answer
 * never adds one. Null for the quick way, which is one page and a choice, and for "Think a bit
 * longer": a bar that starts again at the beginning would look like losing the way.
 */
export function pauseProgress(draft: PauseDraft): { at: number; of: number } | null {
  if (draft.length === "quick" || draft.talk) return null;
  const steps: readonly PauseStep[] =
    draft.length === "trip" ? TRIP : ["item", ...asksOf(draft), "choice"];
  const at = steps.indexOf(pauseStep(draft)) + 1;
  return at ? { at, of: steps.length } : null;
}

/** Every question can be skipped. The one thing it needs is the choice at the end. */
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

export const pauseNext = (draft: PauseDraft): PauseDraft => ({
  ...draft,
  trail: goNext(pauseSteps(draft), draft.trail),
});

/** The way they came, all the way to the first page. */
export function pauseBack(draft: PauseDraft): PauseDraft {
  const [first, ...rest] = draft.trail;
  // The longer way opens from the first page. What they typed goes back there with them.
  if (draft.length === "full" && !rest.length)
    return { ...draft, length: "quick", trail: ["spot"] };
  const trail: Trail<PauseStep> = [first, ...rest.slice(0, -1)];
  // Back over "Think a bit longer", and then over "A few more questions".
  const talk = draft.talk && trail.includes("urge");
  const quick = draft.length === "full" && first === "spot" && !trail.includes("item");
  return { ...draft, trail, talk, length: quick ? "quick" : draft.length };
}

/** "I've decided", from any step. */
export const pauseToChoice = (draft: PauseDraft): PauseDraft => ({
  ...draft,
  trail: goTo(draft.trail, "choice"),
});

/**
 * "A few more questions": from quick to full, keeping every answer. What they left open on the first
 * page is asked again, and Back always goes to where they came from.
 */
export function pauseInFull(data: Data, draft: PauseDraft): PauseDraft {
  if (draft.length !== "quick") return draft;
  const rooms = roomsFor(data);
  const asks: PauseAsk[] = [
    ...(draft.answers.whereLive === undefined ? (["whereLive"] as const) : []),
    ...ALWAYS_ASKED,
    ...(rooms.length > 1 ? (["whichRoom"] as const) : []),
    ...(rooms.length ? (["helpsGoal"] as const) : []),
  ];
  const roomId = rooms.length === 1 ? rooms[0]!.id : null;
  return { ...draft, length: "full", asks, roomId, trail: goTo(draft.trail, "item") };
}

/** The rooms to pick from on the page "whichRoom". */
export const roomsToPick = roomsFor;

/** "Think a bit longer": the pull itself, and then the same choice again. */
export const pauseTalk = (draft: PauseDraft): PauseDraft =>
  draft.talk || draft.length === "trip"
    ? draft
    : { ...draft, talk: true, trail: goTo(draft.trail, "urge") };

/** They have been here before in this one: what stood over the choice then isn't said twice. */
export const choseBefore = ({ trail }: Pick<PauseDraft, "trail">): boolean =>
  trail.filter((step) => step === "choice").length > 1;

/** On a trip there is nothing to wait for: it ends with empty hands or with something in them. */
export function pauseChoices(draft: PauseDraft): PauseOutcome[] {
  return draft.length === "trip" ? ["left", "took"] : ["left", "waiting", "took"];
}

/* ---------------------------------------------------------- what the app works out */

/**
 * Which way their answers lean, to stand over the choice. Null in the quick way, where one answer is
 * all there is, and until there are two clear ones.
 */
export function pauseVerdict(draft: PauseDraft): Weighed | null {
  const answers = answersOf(draft);
  return draft.length === "full" && addsUp(answers) ? suggestVerdict(answers) : null;
}

/**
 * Thoughts that fit this thing and this person, best first: show two or three. The order holds
 * until it is saved. `exclude` is what they have seen, for "show me different ones".
 */
export function pauseReframes(
  cards: readonly ReframeCard[],
  data: Data,
  draft: PauseDraft,
  exclude: readonly Id[] = [],
): ReframeCard[] {
  const { beliefs } = draft;
  const ranked = rankReframes(cards, data, {
    moment: "pause",
    beliefs,
    route: routeOf(draft),
    reasons: allAnswered(answersOf(draft)),
    online: isOnline(data, draft),
    exclude,
  });
  // They gave more than one reason: each is answered once before any of them is answered twice.
  const firsts = new Set<ReframeCard>();
  for (const belief of beliefs) {
    const about = (card: ReframeCard) => !isForAnyone(card) && card.beliefs.includes(belief);
    const first = [...firsts].some(about) ? undefined : ranked.find(about);
    if (first) firsts.add(first);
  }
  return [...ranked].sort((a, b) => Number(firsts.has(b)) - Number(firsts.has(a)));
}

/* -------------------------------------------------------------------- saving */

/**
 * Writes the record and whatever the practice earned. Saving the same draft again corrects the
 * same record: it never makes a second one. With no choice made there is nothing to save.
 */
export function savePause(data: Data, draft: PauseDraft, now: Ms): Change[] {
  if (!draft.outcome) return [];
  const before = data.pauses[draft.id];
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
    verdict: draft.trail.includes("choice") ? (pauseVerdict(draft)?.verdict ?? null) : null,
    verdictChanged: false,
    beliefs: draft.beliefs,
    feeling: draft.feeling,
    reframesSeen: draft.reframesSeen,
    reframeHelped: draft.reframeHelped,
    urgeBefore: draft.urgeBefore,
    urgeAfter: draft.urgeAfter,
    messageToSelf: draft.messageToSelf.trim(),
    outcome: draft.outcome,
    waitUntil: waiting ? draft.waitUntil : null,
    ...(waiting && draft.waitFrom ? { waitFrom: draft.waitFrom } : null),
    waitResult: waiting ? (before?.waitResult ?? null) : null,
    practiceTrip: draft.length === "trip",
    // Said on the page after the choice, where the thing gets its name as well.
    ...(draft.outcome === "took" && before?.letGoPlan
      ? { letGoWhat: before.letGoWhat ?? "", letGoPlan: before.letGoPlan }
      : null),
  };
  const saved = [put("pauses", record)];
  return [...saved, ...rewardPractice(applyChanges(data, saved), now)];
}
