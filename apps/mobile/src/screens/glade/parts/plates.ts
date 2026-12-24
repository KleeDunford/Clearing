import { useWindowDimensions } from "react-native";
import { size, space, useTheme } from "@/theme";

/** How wide each picture is when they stand side by side: three on a phone, two with large text. */
export function usePlates(gap: number = space.s) {
  const { textScale } = useTheme();
  const { width } = useWindowDimensions();
  const room = Math.min(width - 2 * (space.xl - 2), size.page);
  const columns = Math.max(2, Math.floor((room + space.s) / (108 * textScale + space.s)));
  /** Large words on a small phone: anything beside them has to give way. */
  const narrow = width / textScale < 300;
  return { narrow, wide: Math.floor((room - (columns - 1) * gap) / columns) };
}
