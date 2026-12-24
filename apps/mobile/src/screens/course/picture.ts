import type { CardBlock } from "@clearing/content/course";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { drawing, size, useDrawing, useRoom } from "@/theme";
import { asPills } from "./blocks/pick";

/** How wide a letter is on average, for body text and for small text. Measured on the page. */
const LETTER = 8.7;
const SMALL = 7.8;
/** More than one line has a ragged edge, so it takes a little more than its letters do. */
function lines(text: string, width: number, letter = LETTER): number {
  const across = (text.length * letter) / width;
  return across <= 1 ? 1 : Math.ceil(across + 0.2);
}

/** What the app says from their own notes, in letters. Its length isn't known here. */
const FROM_NOTES = 130;

/** An empty page to write on: four lines, and the gap under the question. */
const WRITING = 4 * 34 + 8;

/** About how tall a block will be, in points at the usual text size. A little too much is fine. */
function heightOf(block: CardBlock, width: number): number {
  switch (block.type) {
    case "text":
      return lines(block.text, width) * 28;
    case "items":
      return block.items.reduce(
        (sum, item) => sum + lines(item, width - (block.numbered ? 36 : 24)) * 28 + 12,
        -12,
      );
    case "key":
      return lines(block.text, width, 11.5) * 30 + 20;
    case "example":
      return lines(block.text, width - 36) * 28 + 72;
    case "wrote":
      return 100;
    case "told":
      return 90;
    case "pick": {
      const said = block.options.map((o) => o.reply ?? block.reply ?? "");
      const longest = said.reduce((a, b) => (b.length > a.length ? b : a), "");
      const back = block.tells ? "x".repeat(FROM_NOTES) : longest;
      const reply = back ? lines(back, width) * 28 : 0;
      const across = block.options.reduce((sum, o) => sum + o.label.length * 9 + 54, 0);
      const answers = asPills(block)
        ? Math.ceil((across * 1.15) / width) * 58
        : block.options.reduce(
            (sum, o) => sum + lines(o.label, width - 40) * 28 + 28 + (o.detail ? 22 : 0),
            0,
          );
      return lines(block.question, width) * 26 + 12 + answers + reply;
    }
    case "write":
      return (
        lines(block.label, width) * 26 +
        (block.help ? lines(block.help, width, SMALL) * 24 : 0) +
        WRITING
      );
    case "rate":
      return 340;
    case "twoSides":
      return 2 * (26 + WRITING) + 28 + (block.help ? 44 : 0);
    // The question, the thing on the table, the piles, two lines about it, and a second button.
    case "sortGame":
      return lines(block.prompt, width) * 28 + 172 + (block.piles.length > 3 ? 162 : 104) + 72 + 64;
    case "tool":
      return block.route === "/help" ? 64 : 88;
  }
}

/** The bar at the top, the lesson's name and a title, the edges of the buttons, and the gaps. */
const BAR = 56 + 8;
const OVER = 24 + 4;
const BUTTONS = 12 + 16;
const BUTTON = 56 + 8;

/**
 * How tall the drawing of a card is. It goes under the title and takes the room the words leave, so
 * the last answer, and what is said back, are on the screen with it. When there is not enough left
 * it is the small one, and the page scrolls. It is never left out.
 */
export function usePicture(): (
  title: string,
  blocks: readonly CardBlock[],
  buttons: number,
) => number {
  const { width: across, height, scale } = useRoom();
  const { page: full } = useDrawing();
  const least = Math.min(full, drawing.page[1]);
  const { top, bottom } = useSafeAreaInsets();
  const width = Math.min(across, size.page) - (2 * size.margin) / scale;
  return (title, blocks, buttons) => {
    const words = blocks.reduce((sum, block) => sum + heightOf(block, width) + 16, 0);
    const taken = (OVER + lines(title, width, 13.6) * 36 + 28 + words) * scale;
    const edges = top + BAR + BUTTONS + buttons * BUTTON + bottom;
    const left = height * scale - edges - taken;
    return left >= full ? full : least;
  };
}
