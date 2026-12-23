import { evidenceLine, REFRAME_CARDS } from "@clearing/content/reframes";
import { ownEvidence, ownReframes, profileOf, rankReframes } from "@clearing/core";
import type { Belief, Data, DateKey, Id, ReframeCard } from "@clearing/core";

/** Is the thing not theirs yet, or already at home? Some cards fit one and not the other. */
export type Moment = "pause" | "sort";

/** One page to read: something of their own, or a card. */
export type Thought =
  /** What they wrote themselves. */
  | { kind: "own"; id: Id; text: string }
  /** What they said they are making room for. */
  | { kind: "why"; id: Id; text: string }
  /** What their own notes show. */
  | { kind: "evidence"; id: Id; text: string }
  | { kind: "card"; id: Id; card: ReframeCard };

/** Enough to be heard first, and few enough that a new thought is never far away. */
const MOST_OF_THEIRS = 3;

/** Their own words, then a fact from their own notes, then what they are making room for. */
export function theirThoughts(
  data: Data,
  today: DateKey,
  moment: Moment,
  beliefs: readonly Belief[],
): Thought[] {
  const own = ownReframes(data, beliefs).slice(0, 2);
  const [fact] = ownEvidence(data, today, moment);
  const { why } = profileOf(data);
  const all: Thought[] = [
    ...own.map(({ id, text }) => ({ kind: "own" as const, id, text })),
    ...(fact ? [{ kind: "evidence" as const, id: "evidence", text: evidenceLine(fact) }] : []),
    ...(why.trim() ? [{ kind: "why" as const, id: "why", text: why.trim() }] : []),
  ];
  return all.slice(0, MOST_OF_THEIRS);
}

export const cardThought = (card: ReframeCard): Thought => ({ kind: "card", id: card.id, card });

/** Theirs, then every card about this reason. After a card picked by name, the others like it. */
export function dealThoughts(
  data: Data,
  today: DateKey,
  moment: Moment,
  belief: Belief,
  first?: Id,
): Thought[] {
  const picked = first ? cardById(first) : undefined;
  const cards = rankReframes(REFRAME_CARDS, data, {
    moment,
    beliefs: [belief],
    exclude: picked ? [picked.id] : [],
  }).filter((card) => card.beliefs.includes(belief));
  return picked
    ? [picked, ...cards].map(cardThought)
    : [...theirThoughts(data, today, moment, [belief]), ...cards.map(cardThought)];
}

export const cardById = (id: Id): ReframeCard | undefined =>
  REFRAME_CARDS.find((card) => card.id === id);
