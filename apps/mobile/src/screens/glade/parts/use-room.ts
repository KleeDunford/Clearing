import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { size, space, useTheme } from "@/theme";

/** How much room there is: for the portrait, and for how many letters under it. */
export function useRoom() {
  const { width, height } = useWindowDimensions();
  const { textScale } = useTheme();
  const insets = useSafeAreaInsets();
  const small = height / textScale < 620;
  /** Large words on a small phone: what is said comes before who says it. */
  const tight = small && width / textScale < 300;
  const portrait = Math.round(Math.max(104, Math.min(184, height * 0.2)));

  // The parts round the words, as listen-page lays them out. Nothing is lost when this is a line
  // off: the page scrolls. It is close enough that hardly anybody has to.
  const head = small
    ? 24 + Math.max(84, tight ? 0 : 108 * textScale)
    : portrait + 100 * textScale + 46;
  const page = height - insets.top - insets.bottom - 64 - head;
  const line = 35 * textScale;
  const letters = (Math.min(width - 2 * space.xl, size.page) / (22 * textScale)) * 2.2;
  return {
    small,
    tight,
    portrait,
    /** How many letters fit over a footer with one button in it, or two. */
    fits: (buttons: number) => {
      const footer = 24 + 64 * buttons * Math.min(textScale, 1.15);
      return Math.max(120, Math.floor((page - footer) / line + 0.25) * letters);
    },
  };
}
