import {
  evidenceLine,
  hopeWords,
  lineToKeep,
  REFRAME_CARDS,
  reframeWords,
} from "@clearing/content/reframes";
import {
  hopeOf,
  isForAnyone,
  keepsFirst,
  ownEvidence,
  ownWordsFor,
  rankReframes,
  ruleFor,
} from "@clearing/core";
import type { Belief, Data, DateKey, Id, ReframeCard } from "@clearing/core";

/** Is the thing not theirs yet, or already at home? Some cards fit one and not the other. */
export type Moment = "pause" | "sort";

/** One page to read: something of their own, or a card. */
export type Thought =
  /** What they wrote themselves: a thought, a rule, or what they'd like to be able to do at home. */
  | { kind: "own" | "rule" | "hope"; id: Id; text: string }
  /** What their own notes show. */
  | { kind: "evidence"; id: Id; text: string }
  | { kind: "card"; id: Id; card: ReframeCard };

/** Where something of their own comes from, over the words. */
export const FROM = {
  own: reframeWords.ownTitle,
  rule: reframeWords.ruleTitle,
  hope: hopeWords.label,
  evidence: reframeWords.evidenceTitle,
} as const;

/** Enough to be heard, and few enough that a new thought is never far away. */
const MOST_OF_THEIRS = 2;
/** A handful. More than this and it is a book, with the thing still in their hand. */
const MOST = 7;
/** Where what they want from their home speaks to the reason. */
const HOPE_FITS: readonly Belief[] = ["control", "responsibility", "repair", "deal"];

/** The thoughts they wrote or kept: about this reason, then those they tied to none. */
const ownThoughts = (data: Data, beliefs: readonly Belief[]): Thought[] =>
  ownWordsFor(data, beliefs)
    .slice(0, MOST_OF_THEIRS)
    .map(({ id, text }) => ({ kind: "own", id, text: lineToKeep(text) }));

/**
 * One more thing of theirs: a rule that fits, a fact from their notes, or their hope.
 *
 * A thing that holds a memory may be all that is left of somebody. So nothing is set against it: no
 * rule, no fact about other things, no hope. While nobody has said what makes it hard, their hope
 * stays out of it too.
 */
function alsoTheirs(
  data: Data,
  today: DateKey,
  moment: Moment,
  beliefs: readonly Belief[],
): Thought[] {
  if (beliefs.includes("memory")) return [];
  // Something is tempting them: their rule and their hope stand over the choice already. Read twice,
  // they nag.
  const rule = moment === "pause" ? null : ruleFor(data, moment);
  if (rule) return [{ kind: "rule", id: rule.id, text: rule.text }];
  const [fact] = ownEvidence(data, today, moment);
  if (fact) return [{ kind: "evidence", id: "evidence", text: evidenceLine(fact) }];
  const hope = moment === "pause" ? "" : hopeOf(data);
  const fits = HOPE_FITS.some((b) => beliefs.includes(b));
  return hope && fits ? [{ kind: "hope", id: "hope", text: hope }] : [];
}

/** Everything of theirs, best first. For a page that puts the cards after it. */
export const theirThoughts = (
  data: Data,
  today: DateKey,
  moment: Moment,
  beliefs: readonly Belief[],
): Thought[] => [...ownThoughts(data, beliefs), ...alsoTheirs(data, today, moment, beliefs)];

export const cardThought = (card: ReframeCard): Thought => ({ kind: "card", id: card.id, card });

/**
 * What to read, in order: their own words, then the card that answers what they said, one more
 * thing of theirs, and the other cards. Where a thing holds a memory or is part of them, that they
 * can keep it comes before all of it.
 */
export function inOrder(
  data: Data,
  today: DateKey,
  moment: Moment,
  beliefs: readonly Belief[],
  cards: readonly ReframeCard[],
): Thought[] {
  const [first, ...rest] = cards.map(cardThought);
  const own = ownThoughts(data, beliefs);
  const lead = first ? [first] : [];
  return [
    ...(cards[0]?.first && keepsFirst(beliefs) ? [...lead, ...own] : [...own, ...lead]),
    ...alsoTheirs(data, today, moment, beliefs),
    ...rest,
  ];
}

/**
 * The thoughts for one reason, or for none when they aren't sure what makes it hard. After a card
 * picked by name, the others like it.
 */
export function dealThoughts(
  data: Data,
  today: DateKey,
  moment: Moment,
  belief: Belief | null,
  picked?: ReframeCard,
): Thought[] {
  const beliefs = belief ? [belief] : [];
  const cards = rankReframes(REFRAME_CARDS, data, {
    moment,
    beliefs,
    exclude: picked ? [picked.id] : [],
  });
  return (
    picked ? [picked, ...cards].map(cardThought) : inOrder(data, today, moment, beliefs, cards)
  ).slice(0, MOST);
}

export const cardById = (id: Id): ReframeCard | undefined =>
  REFRAME_CARDS.find((card) => card.id === id);

/** The reason a card is listed under. Null for one that fits whatever makes it hard. */
export const reasonFor = (card: ReframeCard): Belief | null =>
  isForAnyone(card) ? null : (card.beliefs[0] ?? null);
