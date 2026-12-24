import { useRoom, useWide } from "@/theme";

/** One size of drawing in every list on Today. On a narrow phone each name still has one line. */
export const useRowArt = () => (useRoom().width < 375 ? 36 : 40);

/** How wide a letter is on average, in px at the usual size. Measured on the page. */
const LETTER = { heading: 10.4, body: 8.9, written: 9.4 };
const LINE = { heading: 30, body: 28, written: 34 };

/** How many lines these words need, broken where a page breaks them. */
function linesOf(text: string, letters: number): number {
  let [lines, at] = [text ? 1 : 0, 0];
  for (const word of text.split(/\s+/)) {
    if (at && at + 1 + word.length > letters) [lines, at] = [lines + 1, word.length];
    else at += (at ? 1 : 0) + word.length;
  }
  return lines;
}

/** Everything on the first screen of a phone except the words on the card, in px. */
const AROUND = {
  /** The tabs, the greeting, and the space over the card. */
  page: 64 + 106 + 20,
  /** The space under the card, and the line over "Right now". */
  help: 20 + 38,
  /** Their wish under the greeting with its label, and the day in their letter. */
  wish: 62,
  letter: 40,
  /** One row of "Right now". */
  row: 49,
  /** The card's own edges, and its button. */
  card: 2 * 18 + 16 + 56,
  label: 26,
  quiet: 38,
  /** The line over their note, and the space under it. */
  note: 22 + 16,
  /** Two answers, one under the other: the second. */
  second: 8 + 56,
};
/** Narrower than this, two answers stand under each other. */
export const NARROW = 300;

/**
 * How much of the card there is room for on the first screen of a phone. `whole`: all its words, with
 * "Right now" still whole under it. That help is never pushed off for words the card can do without:
 * those go, and a safety step is read on its own page. `answers`: all its words, down to its two
 * answers. It is for what they said themselves about a thing whose day it is, which stays.
 */
export function useFits({ rows, wish, letter }: { rows: number; wish: boolean; letter: boolean }) {
  const { wide } = useWide();
  const { width, height } = useRoom();
  return (words: {
    label?: string;
    /** Their note, over the title. */
    note?: string;
    title: string;
    detail: string;
    quiet: boolean;
    below: boolean;
  }) => {
    // Side by side, nothing is under the card.
    if (wide) return { whole: true, answers: true };
    const inside = width - 2 * 22 - 2 * 18;
    const column = inside - 72 - 12;
    const title = linesOf(words.title, column / LETTER.heading) * LINE.heading;
    const detail = words.detail
      ? 4 + linesOf(words.detail, (words.below ? inside : column) / LETTER.body) * LINE.body
      : 0;
    const label = words.label ? AROUND.label : 0;
    const note = words.note
      ? AROUND.note + linesOf(`“${words.note}”`, inside / LETTER.written) * LINE.written
      : 0;
    const top = words.below ? Math.max(title, 72) + detail : Math.max(title + detail, 72);
    const mine = (wish ? AROUND.wish : 0) + (letter ? AROUND.letter : 0);
    const card = AROUND.page + mine + AROUND.card + label + note + top;
    const help = (words.quiet ? AROUND.quiet : 0) + AROUND.help + rows * AROUND.row;
    return {
      whole: card + help <= height,
      answers: card + (width < NARROW ? AROUND.second : 0) <= height,
    };
  };
}
