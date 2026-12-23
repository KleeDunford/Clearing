import { useContext, useLayoutEffect, useMemo } from "react";
import type { Ref } from "react";
import { Platform, Text } from "react-native";
import type { TextInstance, TextProps, TextStyle } from "react-native";
import { font, type, useTheme } from "@/theme";
import type { Colors, TypeRole } from "@/theme";
import { useHeading } from "./place";
import { bothRefs, StepTitle } from "./step";

export interface TProps extends TextProps {
  as?: TypeRole;
  tone?: keyof Pick<
    Colors,
    "ink" | "inkSoft" | "inkQuiet" | "brand" | "onBrand" | "gold" | "clay" | "water"
  >;
  center?: boolean;
  /**
   * Makes any text a heading, this deep. "title" and "display" are 1, the page's own title, and
   * "heading" is 2 without being told. A label over a group of things under a heading is 3.
   */
  level?: 1 | 2 | 3;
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

/** 0 for text that isn't a heading. A screen can take the role away from large text. */
function levelOf(as: TypeRole, role: TextProps["accessibilityRole"], level?: number) {
  if (level) return level;
  if (role && role !== "header") return 0;
  if (as === "display" || as === "title") return 1;
  return as === "heading" ? 2 : role ? 3 : 0;
}

/** All text in the app. Sizes follow the text-size setting; headings are announced as headings. */
export function T({ as = "body", tone = "ink", center, level, ref, style, ...rest }: TProps) {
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
  const depth = levelOf(as, rest.accessibilityRole, level);
  const spot = useHeading(depth, typeof rest.children === "string" ? rest.children : "");
  const node = useMemo(() => bothRefs(spot, ref), [spot, ref]);
  const stepTitle = useContext(StepTitle);
  useLayoutEffect(() => {
    if (!depth || !stepTitle) return;
    stepTitle(spot.current);
    return () => stepTitle(null);
  }, [depth, stepTitle, spot]);
  return (
    <Text
      accessibilityRole={depth ? "header" : undefined}
      aria-level={depth || undefined}
      maxFontSizeMultiplier={1.6}
      lineBreakStrategyIOS="push-out"
      textBreakStrategy={heading ? "balanced" : "highQuality"}
      {...rest}
      ref={node}
      style={[
        t.family !== font.serif && roomy,
        Platform.OS === "web" && (heading ? evenLines : noStrays),
        base,
        style,
      ]}
    />
  );
}
