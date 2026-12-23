import type { Rating10 } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { radius, space, useTheme } from "@/theme";
import { Tap } from "./pressable";
import { T } from "./text";

const TEN: Rating10[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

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
  return (
    <View style={styles.wrap}>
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
        <T as="small" tone="inkSoft" style={styles.end}>{`0: ${low}`}</T>
        <T as="small" tone="inkSoft" style={[styles.end, styles.right]}>{`10: ${high}`}</T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.s },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.s },
  cell: {
    width: 50,
    height: 52,
    borderRadius: radius.field,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  ends: { flexDirection: "row", justifyContent: "space-between", gap: space.l },
  end: { flex: 1 },
  right: { textAlign: "right" },
});
