import { useWindowDimensions } from "react-native";
import { useTheme } from "@/theme";

/** True when few lines fit: a small phone, or large text. Drawings then make way for the words. */
export function useShort(): boolean {
  const { textScale } = useTheme();
  return useWindowDimensions().height / textScale < 640;
}
