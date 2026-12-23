import { useWindowDimensions } from "react-native";
import { useTheme } from "./index";
import { from } from "./tokens";

/** As far as <T> lets the phone's own text size grow the words. */
const MOST = 1.6;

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
