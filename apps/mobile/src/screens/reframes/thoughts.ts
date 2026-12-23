import { evidenceLine, REFRAME_CARDS, reframeWords } from "@clearing/content/reframes";
import {
  isForAnyone,
  ownEvidence,
  ownReframes,
  profileOf,
  rankReframes,
  ruleFor,
} from "@clearing/core";
import type { Belief, Data, DateKey, Id, ReframeCard } from "@clearing/core";

/** Is the thing not theirs yet, or already at home? Some cards fit one and not the other. */
export type Moment = "pause" | "sort";

/** One page to read: something of their own, or a card. */
export type Thought =
  /** What they wrote themselves: a thought, a rule, or what they are making room for. */
  | { kind: "own" | "rule" | "why"; id: Id; text: string }
  /** What their own notes show. */
  | { kind: "evidence"; id: Id; text: string }
  | { kind: "card"; id: Id; card: ReframeCard };

/** Where something of their own comes from, over the words. */
export const FROM = {
  own: reframeWords.ownTitle,
  rule: reframeWords.ruleTitle,
  why: reframeWords.whyTitle,
  evidence: reframeWords.evidenceTitle,
} as const;

/** Enough to be heard, and few enough that a new thought is never far away. */
const MOST_OF_THEIRS = 2;
/** A handful. More than this and it is a book, with the thing still in their hand. */
const MOST = 7;

/**
 * Their own words first: a rule that fits, a thought they wrote about this, a fact from their
 * notes, what they are making room for.
 *
 * A thing that holds a memory may be all that is left of somebody. So nothing is set against it: no
 * rule, no fact about other things, no hope. Only what they wrote for this kind of thing. While
 * nobody has said what makes it hard, their hope stays out of it too, and what they wrote about
 * something else.
 */
export function theirThoughts(
  data: Data,
  today: DateKey,
  moment: Moment,
  beliefs: readonly Belief[],
): Thought[] {
  const memory = beliefs.includes("memory");
  const fits = (belief: Belief | null) => (belief ? beliefs.includes(belief) : !memory);
  // In a Pause their rule stands over the choice already. Read twice, it starts to nag.
  const rule = memory || moment === "pause" ? null : ruleFor(data, moment);
  const [own] = ownReframes(data, beliefs).filter((w) => fits(w.belief));
  const [fact] = memory ? [] : ownEvidence(data, today, moment);
  const why = profileOf(data).why.trim();
  const wanted =
    moment === "pause" || beliefs.includes("control") || beliefs.includes("responsibility");
  const all: (Thought | false | null | undefined)[] = [
    rule && { kind: "rule", id: rule.id, text: rule.text },
    own && { kind: "own", id: own.id, text: own.text },
    fact && { kind: "evidence", id: "evidence", text: evidenceLine(fact) },
    why !== "" && wanted && !memory && { kind: "why", id: "why", text: why },
  ];
  return all.filter((t) => !!t).slice(0, MOST_OF_THEIRS);
}

export const cardThought = (card: ReframeCard): Thought => ({ kind: "card", id: card.id, card });

/**
 * What to read, in order. For a thing at home: they can keep it, then theirs, then the cards, which
 * lean both ways in turn. After a card picked by name, the others like it. `belief` is null when
 * they aren't sure what makes it hard.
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
  const first = picked ? [picked] : cards.filter((c) => c.first);
  const rest = cards.filter((c) => !c.first);
  return [
    ...first.map(cardThought),
    ...(picked ? [] : theirThoughts(data, today, moment, beliefs)),
    ...rest.map(cardThought),
  ].slice(0, MOST);
}

export const cardById = (id: Id): ReframeCard | undefined =>
  REFRAME_CARDS.find((card) => card.id === id);

/** The reason a card is listed under. Null for one that fits whatever makes it hard. */
export const reasonFor = (card: ReframeCard): Belief | null =>
  isForAnyone(card) ? null : (card.beliefs[0] ?? null);
