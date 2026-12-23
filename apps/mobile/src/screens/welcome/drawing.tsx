import type { SpotName } from "@clearing/content";
import { useWindowDimensions } from "react-native";
import { Spot } from "@/components/art";
import { useTheme } from "@/theme";

/** A drawing over a question. On a short screen it stays away, so the question isn't pushed off. */
export function Drawing({ name }: { name: SpotName }) {
  const { textScale } = useTheme();
  return useWindowDimensions().height / textScale >= 640 ? <Spot name={name} size={112} /> : null;
}
