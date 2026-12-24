import { createContext, useContext } from "react";
import { useWindowDimensions } from "react-native";
import { useTheme } from "./index";
import { MOST } from "./letters";
import { drawing, from } from "./tokens";

/**
 * The window measured in words: what it holds, as if text had its usual size. Someone may have
 * made the letters larger here, on their phone, or both. Drawings give way to words by this.
 */
export function useRoom() {
  const { textScale } = useTheme();
  const { width, height, fontScale } = useWindowDimensions();
  const scale = textScale * Math.min(Math.max(fontScale, 1), MOST);
  return { width: width / scale, height: height / scale, scale };
}

/** `wide`: room for two columns. `desk`: the tabs are down the left side too. */
export function useWide() {
  const { width } = useWindowDimensions();
  return { wide: width >= from.wide, desk: width >= from.desk };
}

/** True inside two columns side by side, where a wide page has no more room than a phone. */
export const InColumns = createContext(false);

/** Below this, in words, a phone counts as small. 390 px with "larger" text is, and so is 320. */
const SMALL = { width: 330, height: 600 };
export type DrawingPlace = keyof typeof drawing;

/**
 * How tall each drawing is on this screen, by where it stands: { page, spot, card, row }. The one
 * rule for the whole app. Large words and small phones make drawings smaller and never take them
 * away: the page scrolls instead. A wide page has them half as large again.
 *
 *   const { card } = useDrawing();
 *   <Spot name="cup" size={card} />
 *
 * <LinkRow>, <Line> and <Empty> ask this themselves.
 */
export function useDrawing(): Record<DrawingPlace, number> {
  const { width, height, scale } = useRoom();
  const { wide } = useWide();
  const inColumns = useContext(InColumns);
  const small = width < SMALL.width || height < SMALL.height;
  const tall = (at: DrawingPlace, most = Infinity) =>
    Math.round(
      small ? drawing[at][1] : Math.min(drawing[at][0] * (wide && !inColumns ? 1.5 : 1), most),
    );
  return {
    // The largest one leaves the words their place on a wide, low window.
    page: tall("page", Math.max(drawing.page[0], height * scale * 0.28)),
    // And this one the question, with what answers it.
    spot: tall("spot", Math.max(drawing.spot[0], height * scale * 0.145)),
    card: tall("card"),
    row: tall("row"),
  };
}
