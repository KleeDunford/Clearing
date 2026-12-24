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
import type { Belief, Change, Data, DateKey, Id, Ms, Route, SortCategory } from "../types";

export * from "./evidence";
export * from "./notebook";
export * from "./one-thing";
export * from "./rules";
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
  /**
   * The one line of it to keep, for "This one helps". It goes in the notebook and comes back the next
   * time, so it comforts, it can stand alone, and it is never the question in the title.
   */
  keep: string;
  /**
   * What makes it hard, for the people this card speaks to. All of them for one that fits anyone,
   * and never "it isn't mine" unless it fits that too: most of them say that they can keep it.
   * When somebody has said what it is, they are shown no card about something else.
   */
  beliefs: Belief[];
  /**
   * The one it answers straight. The others go with their reasons, or are about several things at
   * once: they are read after two of these.
   */
  answers?: Belief;
  /** Which way it leans. Left out when it leans neither way. */
  leans?: "keep" | "letGo";
  /** About things of these kinds and no others: shown when the app knows it is one of them. */
  about?: SortCategory[];
  /**
   * Read before the others like it. "You can keep this" is, where a thing holds a memory or is part
   * of them; where they came with another reason, that is answered first. "Ask them first" is, for a
   * thing that isn't theirs.
   */
  first?: true;
  style: ThinkingStyle | null;
  moment: ReframeMoment;
  /**
   * "online" is about a cart, a sale page or a parcel. "there" is for somebody who has the thing in
   * front of them, at the curb or in a store. Left out, it fits both.
   */
  where?: "online" | "there";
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
  /** It is in an online store: see `isOnline`. */
  online?: boolean;
  /** What is being sorted, when that is known. */
  category?: SortCategory;
  /** Cards already on screen, for "show me another". */
  exclude?: readonly Id[];
}

/**
 * Every card that fits, best first. The same input always gives the same order; a new Pause or
 * Sort session reshuffles the ties, so it is not the same three each time. The weights are guesses.
 *
 * What they said comes first: a card that answers their reason, then one that goes with it, and then
 * one for anybody. For a thing at home
 * ("sort") the two sides then take turns, one that leans to keeping after each one that doesn't, and
 * where it holds a memory or is part of them the very first says that they can keep it.
 */
export function rankReframes(
  cards: readonly ReframeCard[],
  data: Data,
  { moment, beliefs = [], route, reasons = [], online, category, exclude = [] }: ReframeWish,
): ReframeCard[] {
  const answered = (card: ReframeCard) => !!card.fits?.some((r) => reasons.includes(r));
  const helped = helpedCounts(data);
  const pauses = list(data, "pauses");
  const [last, beforeLast] = pauses.map((p) => p.reframesSeen).reverse();
  const usual = beliefs.length ? null : usualBelief(data);
  const shuffle = `${pauses.length}:${Object.keys(data.sorts).length}`;

  const score = (card: ReframeCard) => {
    let n = 3 * draw(card.id, shuffle);
    if (card.beliefs.some((b) => beliefs.includes(b))) n += isForAnyone(card) ? 6 : 9;
    if (card.answers && beliefs.includes(card.answers)) n += 7;
    // Nobody has said what it is about, so a card for anyone is the safest.
    if (!beliefs.length && isForAnyone(card)) n += 4;
    if (usual && card.beliefs.includes(usual)) n += 3;
    // A card about the one at home makes no sense to someone who said they don't have one.
    if (card.fits && reasons.length) n += answered(card) ? 13 : -5;
    // Written for one way of coming in: a guess when that is not known. When it is all that is
    // known about the thing, nothing fits better, but nobody has spoken of a memory.
    if (card.routes) n += !route ? -2 : beliefs.length ? 2 : isAboutMemory(card) ? 0 : 6;
    // A cart and a sale before anything else, for somebody who has one open and hasn't said why.
    if (card.where === "online") n += beliefs.length ? 3 : 8;
    n += 3 * Math.min(3, helped[card.id] ?? 0);
    // More than a card that fits is worth, or that one would come up every time.
    if (last?.includes(card.id)) n -= 17;
    else if (beforeLast?.includes(card.id)) n -= 9;
    return n;
  };

  const ranked = cards
    .filter(
      (c) =>
        (moment === "any" || c.moment === "any" || c.moment === moment) &&
        (!route || !c.routes || c.routes.includes(route)) &&
        (!c.where || (c.where === "online") === !!online) &&
        (beliefs.length
          ? c.beliefs.some((b) => beliefs.includes(b)) || answered(c)
          : !onlyWhenSaid(c)) &&
        (!c.about || (category && c.about.includes(category)) || answered(c)) &&
        !exclude.includes(c.id),
    )
    .map((card) => ({ card, n: score(card) }))
    .sort((a, b) => b.n - a.n || (a.card.id < b.card.id ? -1 : 1))
    .map((x) => x.card);
  return moment === "sort" ? inTurns(ranked, keepsFirst(beliefs)) : ranked;
}

/**
 * A thing that holds a memory or is part of them: the first word is that they can keep it. The same
 * while nobody has said what makes it hard, because it may be either.
 */
export const keepsFirst = (beliefs: readonly Belief[]): boolean =>
  !beliefs.length || beliefs.includes("memory") || beliefs.includes("emotional");

/** Every reason but "it isn't mine", which has cards of its own. */
export const isForAnyone = (card: ReframeCard): boolean =>
  BELIEFS.every((belief) => belief === "notMine" || card.beliefs.includes(belief));

const isAboutMemory = (card: ReframeCard): boolean =>
  !isForAnyone(card) && card.beliefs.includes("memory");

/** "They'd like it back" and "could it go back?" guess too much where nobody has said a word of it. */
const onlyWhenSaid = ({ beliefs }: ReframeCard): boolean =>
  beliefs.length > 0 && beliefs.every((belief) => belief === "paid" || belief === "notMine");

function inTurns(ranked: readonly ReframeCard[], keepFirst: boolean): ReframeCard[] {
  // "You can keep this" leads the ones that lean to keeping, wherever they begin.
  const inOrder = [...ranked].sort((a, b) => Number(!!b.first) - Number(!!a.first));
  const keep = inOrder.filter((c) => c.leans === "keep");
  const others = inOrder.filter((c) => c.leans !== "keep");
  // Two answers to what they said, and then what speaks for keeping.
  const lead = keepFirst && keep[0]?.first ? keep.splice(0, 1) : others.splice(0, 1);
  const turns = Array.from({ length: Math.max(keep.length, others.length) }, (_, i) => i);
  return [...lead, ...turns.flatMap((i) => [others[i], keep[i]].filter((c) => c !== undefined))];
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

/** Every reason there is. Which of them to ask about where is in content. */
export const BELIEFS: readonly Belief[] = [
  "emotional",
  "memory",
  "control",
  "responsibility",
  "deal",
  "repair",
  "paid",
  "notMine",
];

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
