import type { CourseCard } from "@clearing/content/course";
import { useState } from "react";
import { asList } from "./answers";
import type { Answer, Block } from "./answers";

export interface SortGame {
  block: Block<"sortGame">;
  /** Which pile each thing went in, in the order of the things. */
  piles: string[];
  /** The thing on the table. */
  at: number;
  /** Its pile, once it has one. Another tap moves it. */
  pile: string | undefined;
  /** The first thing of this sitting, when the question is worth reading again. */
  opening: boolean;
  over: boolean;
  put: (pile: string) => void;
  next: () => void;
  again: () => void;
}

/** The sorting practice on a card, if it has one. Kept above the card, because it runs the footer. */
export function useSortGame(
  card: CourseCard,
  answers: Record<string, Answer>,
  answer: (id: string, value: Answer) => void,
): SortGame | null {
  // The thing on the table for each game, once one has been touched in this sitting.
  const [table, setTable] = useState<Record<string, number>>({});
  const block = card.blocks.find((b) => b.type === "sortGame");
  if (!block) return null;
  const piles = asList(answers[block.id]).slice(0, block.things.length);
  const at = table[block.id] ?? piles.length;
  const move = (thing: number) => setTable((all) => ({ ...all, [block.id]: thing }));
  return {
    block,
    piles,
    at,
    pile: piles[at],
    opening: table[block.id] === undefined || at === 0,
    over: at >= block.things.length,
    put(pile) {
      move(at);
      answer(block.id, [...piles.slice(0, at), pile]);
    },
    next: () => move(at + 1),
    again() {
      move(0);
      answer(block.id, []);
    },
  };
}
