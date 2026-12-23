import Feather from "@expo/vector-icons/Feather";
import type { ComponentProps } from "react";
import { useTheme } from "@/theme";

export type IconName = ComponentProps<typeof Feather>["name"];

/** Line icons. They grow a little with the text. Decorative: give the pressable around it the label. */
export function Icon({
  name,
  size = 24,
  color,
}: {
  name: IconName;
  size?: number;
  color?: string;
}) {
  const theme = useTheme();
  return (
    <Feather
      name={name}
      size={Math.round(size * Math.min(theme.textScale, 1.15))}
      color={color ?? theme.color.ink}
      accessible={false}
      importantForAccessibility="no"
      aria-hidden
    />
  );
}
