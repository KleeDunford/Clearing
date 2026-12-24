import { useState } from "react";
import type { ReactNode } from "react";
import { Platform, StyleSheet, useWindowDimensions, View } from "react-native";
import type { LayoutChangeEvent } from "react-native";
import { T } from "@/components";
import { size, space, useTheme } from "@/theme";

/** How much bigger than planned words are drawn: the app's own setting times the phone's. */
export function useWordScale(): number {
  const { textScale } = useTheme();
  return textScale * Math.min(useWindowDimensions().fontScale, 1.6);
}

/** How wide a drawing may be: that of a plain screen, until the real width is known. */
function useWidth() {
  const [width, setWidth] = useState(Math.min(useWindowDimensions().width - 44, size.page));
  const onLayout = (e: LayoutChangeEvent) => {
    // A tab under another screen is laid out with no width at all.
    if (e.nativeEvent.layout.width > 0) setWidth(e.nativeEvent.layout.width);
  };
  return { width, onLayout };
}

/** A drawing of numbers. A screen reader meets a list of sentences in its place. */
export function Chart({
  title,
  rows,
  draw,
}: {
  /** What the drawing is of, read out with the list. */
  title?: string;
  /** One sentence for each thing drawn. */
  rows: string[];
  /** Draws it `width` wide. Decorative: `rows` says it all. */
  draw: (width: number) => ReactNode;
}) {
  const { width, onLayout } = useWidth();
  return (
    <View onLayout={onLayout}>
      <ReadInstead title={title} rows={rows} />
      <View aria-hidden importantForAccessibility="no-hide-descendants">
        {draw(width)}
      </View>
    </View>
  );
}

/** The list a screen reader meets where the drawing is. Browsers need real text for it. */
function ReadInstead({ title, rows }: { title?: string; rows: string[] }) {
  if (Platform.OS === "web")
    return (
      <View role="list" accessibilityLabel={title} style={styles.unseen}>
        {rows.map((row, i) => (
          <View key={i} role="listitem">
            <T>{row}</T>
          </View>
        ))}
      </View>
    );
  return (
    <View style={StyleSheet.absoluteFill}>
      {rows.map((row, i) => (
        <View key={i} accessible accessibilityLabel={row} style={styles.fill} />
      ))}
    </View>
  );
}

/** The dates at the foot of a drawing that runs over time. One is enough when they are the same. */
export function Dates({ from, to, inset = 0 }: { from: string; to: string; inset?: number }) {
  return (
    <View style={[styles.dates, { paddingHorizontal: inset }]}>
      <T as="small" tone="inkSoft">
        {from === to ? "" : from}
      </T>
      <T as="small" tone="inkSoft">
        {to}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  dates: { flexDirection: "row", justifyContent: "space-between", gap: space.m },
  unseen: { position: "absolute", width: 1, height: 1, overflow: "hidden" },
  fill: { flex: 1 },
});
