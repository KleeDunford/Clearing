import { useContext, useLayoutEffect, useMemo, useState } from "react";
import type { Ref } from "react";
import { Platform, Text } from "react-native";
import type { TextInstance, TextProps, TextStyle } from "react-native";
import { font, size, type, useTheme } from "@/theme";
import type { Colors, TypeRole } from "@/theme";
import { evenUpToTwo, unbroken } from "./breaks";
import { useHeading } from "./place";
import { bothRefs, StepTitle } from "./step";
import { fitsIn } from "./word-width";

export interface TProps extends TextProps {
  as?: TypeRole;
  tone?: keyof Pick<
    Colors,
    "ink" | "inkSoft" | "inkQuiet" | "brand" | "onBrand" | "onMain" | "gold" | "clay" | "water"
  >;
  center?: boolean;
  /**
   * Makes any text a heading, this deep. "title" and "display" are 1, the page's own title, and
   * "heading" is 2 without being told. A label over a group of things under a heading is 3.
   */
  level?: 1 | 2 | 3;
  /**
   * The px it is sure to have, where that is known. A short last word then stays with the one before
   * it if both fit in that. Without it, only if they fit wherever they stand.
   */
  room?: number;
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
 * A word longer than the line breaks at its end, and doesn't run out of its box. Phones do that by
 * themselves. In a browser it also has to be told that it may get narrower than its longest word.
 */
const breaks = Platform.OS === "web" && ({ overflowWrap: "anywhere", flexShrink: 1 } as object);

/**
 * Large serif words are easy to read already. They grow about half as much as the rest, so that a
 * greeting doesn't push the page off a small phone.
 */
const SERIF_GROWS = 0.6;
const isSerif = (as: TypeRole) =>
  type[as].family === font.serif || type[as].family === font.serifItalic;
/** What the text-size setting does to one kind of text. */
export const scaleOf = (as: TypeRole, textScale: number) =>
  isSerif(as) ? 1 + (textScale - 1) * SERIF_GROWS : textScale;

/** 0 for text that isn't a heading. A screen can take the role away from large text. */
function levelOf(as: TypeRole, role: TextProps["accessibilityRole"], level?: number) {
  if (level) return level;
  if (role && role !== "header") return 0;
  if (as === "display" || as === "title") return 1;
  return as === "heading" ? 2 : role ? 3 : 0;
}

/** All text in the app. Sizes follow the text-size setting; headings are announced as headings. */
export function T({ as = "body", tone = "ink", center, level, room, ref, style, ...rest }: TProps) {
  const { color, textScale } = useTheme();
  const t = type[as];
  const scale = scaleOf(as, textScale);
  const base: TextStyle = {
    fontFamily: t.family,
    fontSize: t.size * scale,
    lineHeight: t.line * scale,
    color: color[tone],
    textAlign: center ? "center" : undefined,
    // A page can be wider than a line that is good to read.
    maxWidth: center ? undefined : size.page,
  };
  const heading = as === "display" || as === "title" || as === "heading";
  const depth = levelOf(as, rest.accessibilityRole, level);
  const spot = useHeading(depth, typeof rest.children === "string" ? rest.children : "");
  const node = useMemo(() => bothRefs(spot, ref), [spot, ref]);
  // Android can say how many lines there are. Browsers: evenUpToTwo. An iPhone has no even lines.
  const [long, setLong] = useState(false);
  useLayoutEffect(() => (heading ? evenUpToTwo(spot.current) : undefined), [heading, spot]);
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
      lineBreakStrategyIOS={heading ? "push-out" : "none"}
      textBreakStrategy={heading && !long ? "balanced" : "simple"}
      onTextLayout={
        heading && Platform.OS === "android"
          ? (e) => setLong(e.nativeEvent.lines.length > 2)
          : undefined
      }
      {...rest}
      ref={node}
      style={[!isSerif(as) && roomy, breaks, base, style]}
    >
      {unbroken(rest.children, fitsIn(as, scale, room))}
    </Text>
  );
}
