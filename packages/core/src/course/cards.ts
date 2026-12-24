/**
 * Which pages of a lesson are there for this person, and how long they still take. Some pages speak
 * to an answer they gave on an earlier one, so two people can read the same lesson differently.
 */
import type { CourseProgress, Id } from "../types";

/**
 * With a `value`: one of the first two things they picked in that question. More would make the
 * lesson long again. Without one: anything they answered there. Of two sides that is the second.
 */
export interface CardNeeds {
  id: Id;
  value?: string;
}
interface Card {
  id: Id;
  needs?: CardNeeds;
}
type Answers = CourseProgress["answers"];

const SPOKEN_TO = 2;

function has(answers: Answers, { id, value }: CardNeeds): boolean {
  const answer = answers[id];
  const all = Array.isArray(answer) ? answer : [String(answer ?? "")];
  return value === undefined
    ? Boolean(all.at(-1)?.trim())
    : all.slice(0, SPOKEN_TO).includes(value);
}

export const cardsFor = <C extends Card>(
  day: { cards: readonly C[] },
  answers: Answers = {},
): C[] => day.cards.filter((card) => !card.needs || has(answers, card.needs));

/** About how many minutes are left, from the page at `index` in the whole lesson. Never none. */
export function minutesLeft(
  day: { cards: readonly Card[]; minutes: number },
  answers: Answers = {},
  index = 0,
): number {
  const cards = cardsFor(day, answers);
  const left = cards.filter((card) => day.cards.indexOf(card) >= index).length;
  return Math.max(1, Math.round((day.minutes * left) / Math.max(1, cards.length)));
}
