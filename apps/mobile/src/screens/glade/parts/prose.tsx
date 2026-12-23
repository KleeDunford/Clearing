import type { ReactNode } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { T } from "@/components";
import { font, space, useTheme } from "@/theme";

/** What somebody says, set like the text of a book: the serif, larger, with room between lines. */
export function Prose({ children }: { children: string }) {
  const { textScale } = useTheme();
  // `heading` gives it the serif and lets a new step hand it to a screen reader. It isn't one, so
  // it isn't called one, and its lines run to the edge of the page.
  return (
    <T
      as="heading"
      accessibilityRole={undefined}
      aria-level={undefined}
      textBreakStrategy="highQuality"
      style={[styles.prose, { fontSize: 22 * textScale, lineHeight: 35 * textScale }]}
    >
      {children}
    </T>
  );
}

/** A line in the slanted hand: the name of a story, or which part this is. */
export function Aside({ children, center }: { children: ReactNode; center?: boolean }) {
  const { textScale } = useTheme();
  return (
    <T tone="inkSoft" center={center} style={[styles.aside, { fontSize: 20 * textScale }]}>
      {children}
    </T>
  );
}

/** Space, a short pen line, and space. */
export function Rule() {
  const { color } = useTheme();
  return <View style={[styles.rule, { backgroundColor: color.line }]} aria-hidden />;
}

const styles = StyleSheet.create({
  prose: { ...(Platform.OS === "web" && ({ textWrap: "pretty" } as object)) },
  aside: { fontFamily: font.serifItalic, letterSpacing: 0 },
  rule: { width: 56, height: 1.5, borderRadius: 1, alignSelf: "center", marginVertical: space.xs },
});
