import type { Rating10 } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { radius, size, space, useTheme } from "@/theme";
import { Tap } from "./pressable";
import { T } from "./text";

const TEN: Rating10[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const GAP = 5;

/** Even rows that never leave the 10 on its own: 11 across, or 6 and 5, or 4, 4 and 3. */
const columns = (width: number) =>
  [11, 6].find((n) => n * size.target + (n - 1) * GAP <= width) ?? 4;

/** Discomfort and urge ratings, 0 to 10. Numbers, not a slider: easier to hit and to read aloud. */
export function RatingTen({
  value,
  onChange,
  label,
  low,
  high,
}: {
  value: Rating10 | null;
  onChange: (value: Rating10) => void;
  label: string;
  low: string;
  high: string;
}) {
  const { color } = useTheme();
  // The width of a plain screen, until the real one is known.
  const [width, setWidth] = useState(Math.min(useWindowDimensions().width - 44, size.page));
  const across = columns(width);
  const cell = Math.floor((width - (across - 1) * GAP) / across);
  return (
    <View style={styles.wrap} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.grid}>
        {TEN.map((n) => {
          const on = n === value;
          return (
            <Tap
              key={n}
              onPress={() => onChange(n)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              aria-checked={on}
              accessibilityLabel={n === 0 ? `0, ${low}` : n === 10 ? `10, ${high}` : String(n)}
              style={[
                styles.cell,
                {
                  width: cell,
                  backgroundColor: on ? color.brand : color.card,
                  borderColor: on ? color.brand : color.lineStrong,
                },
              ]}
            >
              <T as="strong" tone={on ? "onBrand" : "ink"} center>
                {n}
              </T>
            </Tap>
          );
        })}
      </View>
      <View style={styles.ends}>
        <T as="small" tone="inkSoft">{`0: ${low}`}</T>
        <T as="small" tone="inkSoft">{`10: ${high}`}</T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.s },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: GAP },
  cell: {
    minHeight: 52,
    borderRadius: radius.field,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  // Side by side when there is room, one above the other when there isn't.
  ends: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    columnGap: space.xl,
  },
});
