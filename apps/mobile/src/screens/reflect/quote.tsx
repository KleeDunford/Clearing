import type { TextProps } from "react-native";
import { T } from "@/components";
import { font, useTheme } from "@/theme";

/** Something somebody said or wrote: the person themselves, or a visitor. */
export function Quote({ children, ...rest }: TextProps) {
  const { textScale } = useTheme();
  const type = { fontSize: 21 * textScale, lineHeight: 30 * textScale };
  return (
    <T {...rest} style={[{ fontFamily: font.serifItalic, letterSpacing: 0 }, type]}>
      {children}
    </T>
  );
}
