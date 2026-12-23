import { patternWords } from "@clearing/content/patterns";
import { useState } from "react";
import type { ReactNode } from "react";
import { Platform, StyleSheet, useWindowDimensions, View } from "react-native";
import type { LayoutChangeEvent } from "react-native";
import { Icon, T, Tap } from "@/components";
import { size, space, useTheme } from "@/theme";

/** How much bigger than planned words are drawn: the app's own setting times the phone's. */
export function useWordScale(): number {
  const { textScale } = useTheme();
  return textScale * Math.min(useWindowDimensions().fontScale, 1.6);
}

/** How wide a drawing may be: that of a plain screen, until the real width is known. */
export function useWidth() {
  const [width, setWidth] = useState(Math.min(useWindowDimensions().width - 44, size.page));
  const onLayout = (e: LayoutChangeEvent) => {
    // A tab under another screen is laid out with no width at all.
    if (e.nativeEvent.layout.width > 0) setWidth(e.nativeEvent.layout.width);
  };
  return { width, onLayout };
}

/**
 * A drawing of numbers, and the same numbers as a list for anyone who would rather read them.
 * A screen reader always gets the list, in the drawing's place.
 */
export function Chart({
  title,
  rows,
  draw,
  note,
  children,
}: {
  /** What the drawing is of. A page can have several, and their buttons look the same. */
  title: string;
  /** One sentence for each thing drawn. */
  rows: string[];
  /** Draws it `width` wide. Decorative: `rows` says it all. */
  draw: (width: number) => ReactNode;
  /** A quiet line that is true of the numbers either way, so it stays with the list too. */
  note?: string;
  /** What to read before the drawing, such as a key. It goes away with the drawing. */
  children?: ReactNode;
}) {
  const { color } = useTheme();
  const [asList, setAsList] = useState(false);
  const { width, onLayout } = useWidth();
  const button = asList ? patternWords.showChart : patternWords.showList;
  return (
    <View style={styles.chart} onLayout={onLayout}>
      {asList ? (
        <View role="list">
          {rows.map((row, i) => (
            <View
              key={i}
              role="listitem"
              style={[styles.row, i > 0 && { borderTopWidth: 1, borderTopColor: color.line }]}
            >
              <T>{row}</T>
            </View>
          ))}
        </View>
      ) : (
        <>
          {children}
          <View>
            <ReadInstead rows={rows} />
            <View aria-hidden importantForAccessibility="no-hide-descendants">
              {draw(width)}
            </View>
          </View>
        </>
      )}
      {note ? (
        <T as="small" tone="inkSoft">
          {note}
        </T>
      ) : null}
      <Tap
        accessibilityLabel={patternWords.showFor(button, title)}
        onPress={() => setAsList(!asList)}
        style={styles.toggle}
      >
        <Icon name={asList ? "bar-chart-2" : "list"} size={20} color={color.brand} />
        <T as="label" tone="brand" style={styles.toggleLabel}>
          {button}
        </T>
      </Tap>
    </View>
  );
}

/** The list a screen reader meets where the drawing is. Browsers need real text for it. */
function ReadInstead({ rows }: { rows: string[] }) {
  if (Platform.OS === "web")
    return (
      <View role="list" style={styles.unseen}>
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

/** Makes a group of words and marks one thing to a screen reader, said as a sentence. */
export const saidAs = (label: string) => ({
  accessible: true,
  accessibilityLabel: label,
  ...(Platform.OS === "web" && { role: "img" as const }),
});

const styles = StyleSheet.create({
  chart: { gap: space.m },
  row: { paddingVertical: space.m },
  dates: { flexDirection: "row", justifyContent: "space-between", gap: space.m },
  toggle: { flexDirection: "row", alignItems: "center", gap: space.s, alignSelf: "flex-start" },
  toggleLabel: { flexShrink: 1 },
  unseen: { position: "absolute", width: 1, height: 1, overflow: "hidden" },
  fill: { flex: 1 },
});
