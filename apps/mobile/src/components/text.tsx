import { useContext } from "react";
import type { Ref } from "react";
import { Platform, Text } from "react-native";
import type { TextInstance, TextProps, TextStyle } from "react-native";
import { font, type, useTheme } from "@/theme";
import type { Colors, TypeRole } from "@/theme";
import { StepTitle } from "./step";

export interface TProps extends TextProps {
  as?: TypeRole;
  tone?: keyof Pick<
    Colors,
    "ink" | "inkSoft" | "inkQuiet" | "brand" | "onBrand" | "gold" | "clay" | "water"
  >;
  center?: boolean;
  ref?: Ref<TextInstance>;
}

/**
 * Plus Jakarta Sans has very narrow gaps between words (0.17 of the text size, where most fonts
 * have 0.25), which is hard going for a slow reader. Phones can only open up every letter a
 * little; browsers can also widen the gaps themselves.
 */
export const roomy = {
  letterSpacing: 0.2,
  ...(Platform.OS === "web" && ({ wordSpacing: "0.06em" } as object)),
};

/**
 * Keeps a last word from sitting on a line of its own. Titles break into even lines; other text
 * takes a word down to keep it company.
 */
const evenLines = { textWrap: "balance" } as object;
const noStrays = { textWrap: "pretty" } as object;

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
  const stepTitle = useContext(StepTitle);
  return (
    <Text
      accessibilityRole={heading ? "header" : undefined}
      aria-level={as === "heading" ? 2 : heading ? 1 : undefined}
      maxFontSizeMultiplier={1.6}
      lineBreakStrategyIOS="push-out"
      textBreakStrategy={heading ? "balanced" : "highQuality"}
      ref={stepTitle && heading ? stepTitle : undefined}
      {...rest}
      style={[
        t.family !== font.serif && roomy,
        Platform.OS === "web" && (heading ? evenLines : noStrays),
        base,
        style,
      ]}
    />
  );
}
