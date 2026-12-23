import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { size, space, useTheme } from "@/theme";

/** How much room there is: for the portrait, and for how many letters under it. */
export function useRoom() {
  const { width, height } = useWindowDimensions();
  const { textScale } = useTheme();
  const insets = useSafeAreaInsets();
  const small = height / textScale < 620;
  const portrait = Math.round(Math.max(104, Math.min(184, height * 0.2)));
  const head = small ? 100 : portrait + 100 * textScale + 40;
  const footer = 88 * Math.min(textScale, 1.15);
  const text = height - insets.top - insets.bottom - 56 - head - footer - space.xl;
  const letters = (Math.min(width - 2 * space.xl, size.page) / (22 * textScale)) * 2.05;
  return { small, portrait, fits: Math.max(120, Math.floor(text / (35 * textScale)) * letters) };
}
