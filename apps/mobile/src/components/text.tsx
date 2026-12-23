import { Text } from "react-native";
import type { TextProps, TextStyle } from "react-native";
import { type, useTheme } from "@/theme";
import type { Colors, TypeRole } from "@/theme";

export interface TProps extends TextProps {
  role?: never;
  as?: TypeRole;
  tone?: keyof Pick<
    Colors,
    "ink" | "inkSoft" | "inkQuiet" | "brand" | "onBrand" | "gold" | "clay" | "water"
  >;
  center?: boolean;
}

/** All text in the app. Sizes follow the text-size setting; headings are announced as headings. */
export function T({ as = "body", tone = "ink", center, style, ...rest }: TProps) {
  const { color, textScale } = useTheme();
  const t = type[as];
  const base: TextStyle = {
    fontFamily: t.family,
    fontSize: t.size * textScale,
    lineHeight: t.line * textScale,
    color: color[tone],
    textAlign: center ? "center" : undefined,
  };
  const heading = as === "display" || as === "title" || as === "heading";
  return (
    <Text
      accessibilityRole={heading ? "header" : undefined}
      maxFontSizeMultiplier={1.6}
      {...rest}
      style={[base, style]}
    />
  );
}
