/**
 * Reframes (S5): other ways to see a thing, matched to the person. The cards are words, so they
 * live in packages/content and are passed in. Nothing here decides for anyone: it picks what to
 * offer first.
 */
import { chosenBeliefs } from "../course";
import { list, patchMain, profileOf } from "../data";
import type { VerdictReason } from "../pause";
import { draw } from "../random";
import { journalDateFor } from "../time";
import type { Belief, Change, Data, DateKey, Id, Ms, Route } from "../types";

export * from "./evidence";
export * from "./notebook";
export * from "./two-sides";

export type ThinkingStyle = "allOrNothing" | "justInCase" | "overestimatingNeed" | "perfectlyGood";
export type ReframeMoment = "pause" | "sort" | "any";

export interface ReframeCard {
  /** Stable: saved in `reframesSeen` and `reframeHelped`. */
  id: Id;
  /** A short question or statement. */
  title: string;
  /** Two or three sentences. */
  body: string;
  beliefs: Belief[];
  style: ThinkingStyle | null;
  moment: ReframeMoment;
  /** Which ways of coming in it fits. Null fits all: a price means nothing for a free thing (F4). */
  routes: Route[] | null;
  /** The answers in a Pause that this card speaks to, if it was written for one. */
  fits?: VerdictReason[];
}

export interface ReframeWish {
  moment: ReframeMoment;
  /** What they said is pulling them now. */
  beliefs?: readonly Belief[];
  route?: Route;
  /** From `suggestVerdict`, in a Pause. */
  reasons?: readonly VerdictReason[];
  /** Cards already on screen, for "show me another". */
  exclude?: readonly Id[];
}

/**
 * Every card that fits, best first. The same input always gives the same order; a new Pause or
 * Sort session reshuffles the ties, so it is not the same three each time. The weights are guesses.
 */
export function rankReframes(
  cards: readonly ReframeCard[],
  data: Data,
  { moment, beliefs = [], route, reasons = [], exclude = [] }: ReframeWish,
): ReframeCard[] {
  const helped = helpedCounts(data);
  const pauses = list(data, "pauses");
  const [last, beforeLast] = pauses.map((p) => p.reframesSeen).reverse();
  const usual = beliefs.length ? null : usualBelief(data);
  const shuffle = `${pauses.length}:${Object.keys(data.sorts).length}`;

  const score = (card: ReframeCard) => {
    let n = 3 * draw(card.id, shuffle);
    if (card.beliefs.some((b) => beliefs.includes(b))) n += 6;
    if (usual && card.beliefs.includes(usual)) n += 3;
    // A card about the one at home makes no sense to someone who said they don't have one.
    if (card.fits && reasons.length) n += card.fits.some((r) => reasons.includes(r)) ? 5 : -5;
    // Written for one way of coming in: better when that is known, a guess when it is not.
    if (card.routes) n += route ? 2 : -2;
    n += 3 * Math.min(3, helped[card.id] ?? 0);
    // More than a matching belief is worth, or the one card that fits would come up every time.
    if (last?.includes(card.id)) n -= 7;
    else if (beforeLast?.includes(card.id)) n -= 4;
    return n;
  };

  return cards
    .filter(
      (c) =>
        (moment === "any" || c.moment === "any" || c.moment === moment) &&
        (!route || !c.routes || c.routes.includes(route)) &&
        !exclude.includes(c.id),
    )
    .map((card) => ({ card, n: score(card) }))
    .sort((a, b) => b.n - a.n || (a.card.id < b.card.id ? -1 : 1))
    .map((x) => x.card);
}

/** Years of evenings, and a small record still. The oldest go first. */
const MOST_MARKS = 300;

/** "This one helps", said on the page of thoughts. Once a day for each thought is enough. */
export function markHelped(data: Data, reframeId: Id, now: Ms): Change[] {
  const { helped = [] } = profileOf(data);
  const mark = `${journalDateFor(now)}:${reframeId}`;
  if (helped.includes(mark)) return [];
  return [patchMain(data, "profile", { helped: [...helped, mark].slice(-MOST_MARKS) }, now)];
}

/** Every time a thought was marked as having helped, in a Pause, in a Sort or on its own. */
export function helpedMarks(data: Data): { id: Id; journalDate: DateKey }[] {
  const inPractice = [...list(data, "pauses"), ...list(data, "sorts")].flatMap(
    ({ reframeHelped: id, journalDate }) => (id ? [{ id, journalDate }] : []),
  );
  // Read from inside a Pause and marked in both places, it helped once.
  const known = new Set(inPractice.map((m) => `${m.journalDate}:${m.id}`));
  const alone = (profileOf(data).helped ?? [])
    .filter((mark) => !known.has(mark))
    .map((mark) => ({ journalDate: mark.slice(0, 10), id: mark.slice(11) }));
  return [...inPractice, ...alone];
}

function helpedCounts(data: Data): Record<Id, number> {
  const counts: Record<Id, number> = {};
  for (const { id } of helpedMarks(data)) counts[id] = (counts[id] ?? 0) + 1;
  return counts;
}

/** Cards this person said helped, most often first. */
export function reframesThatHelped(data: Data): { id: Id; times: number }[] {
  return Object.entries(helpedCounts(data))
    .map(([id, times]) => ({ id, times }))
    .sort((a, b) => b.times - a.times || (a.id < b.id ? -1 : 1));
}

const BELIEFS: readonly Belief[] = ["emotional", "memory", "control", "responsibility"];

/** The belief they have named most often. Null before they have named one. */
export function usualBelief(data: Data): Belief | null {
  const named = [
    ...list(data, "pauses"),
    ...list(data, "sorts"),
    ...list(data, "reflections"),
  ].flatMap((r) => r.beliefs);
  const times = (b: Belief) => named.filter((x) => x === b).length;
  const top = [...BELIEFS].sort((a, b) => times(b) - times(a))[0];
  if (top && times(top)) return top;
  // Nothing named in the moment yet: what they picked in the lesson about it, if they have.
  return chosenBeliefs(data)[0] ?? null;
}
