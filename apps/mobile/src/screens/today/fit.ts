import { useRoom, useWide } from "@/theme";

/** How wide a letter is on average, in px at the usual size. Measured on the page. */
const LETTER = { heading: 10.4, body: 8.9 };
const LINE = { heading: 30, body: 28 };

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
  /** The tabs, the greeting, the space round the card, and the line over "Right now". */
  page: 64 + 106 + 2 * 20 + 38,
  /** Their wish under the greeting. */
  wish: 32,
  /** One row of "Right now". */
  row: 49,
  /** The card's own edges, and its button. */
  card: 2 * 18 + 16 + 56,
  label: 26,
  quiet: 38,
};

/**
 * Whether all the words of the card fit, with "Right now" still whole on the first screen under it.
 * That help is never pushed off a phone, so the card gives way: what it can do without goes, and a
 * safety step is read on its own page.
 */
export function useFits({ rows, wish }: { rows: number; wish: boolean }) {
  const { wide } = useWide();
  const { width, height } = useRoom();
  /** `beside`: what stands next to the words, in px. */
  return (words: {
    label?: string;
    title: string;
    detail: string;
    quiet: boolean;
    below: boolean;
  }) => {
    // Side by side, nothing is under the card.
    if (wide) return true;
    const inside = width - 2 * 22 - 2 * 18;
    const column = inside - 72 - 12;
    const title = linesOf(words.title, column / LETTER.heading) * LINE.heading;
    const detail =
      4 + linesOf(words.detail, (words.below ? inside : column) / LETTER.body) * LINE.body;
    const label = words.label ? AROUND.label : 0;
    const top = words.below ? Math.max(title, 72) + detail : Math.max(title + detail, 72);
    const card = AROUND.card + label + top + (words.quiet ? AROUND.quiet : 0);
    return AROUND.page + (wish ? AROUND.wish : 0) + rows * AROUND.row + card <= height;
  };
}
