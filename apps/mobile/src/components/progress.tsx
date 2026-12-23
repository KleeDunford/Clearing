import { kitWords } from "@clearing/content/kit";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { motion, useTheme } from "@/theme";

/**
 * How far along: which step of how many, or a part from 0 to 1. Give the steps where there are
 * any: "Step 3 of 8" is said along with the title of each step, and a part has nothing to say.
 */
export type Progress = number | { at: number; of: number };

/** Nothing out of nothing (0 / 0) counts as 0. */
export const partOf = (value: Progress) =>
  Math.max(0, Math.min(1, (typeof value === "number" ? value : value.at / value.of) || 0));

/** The same in words, for whoever can't see the bar. */
export const progressWords = (value: Progress) =>
  typeof value === "number" ? undefined : kitWords.step(value.at, value.of);

export function ProgressBar({ value }: { value: Progress }) {
  const { calm, color } = useTheme();
  const part = partOf(value);
  const now = Math.round(part * 100);
  const text = progressWords(value);
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={kitWords.progress}
      accessibilityValue={{ min: 0, max: 100, now, text }}
      // The same for a browser, which has never heard of the line above.
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={now}
      aria-valuetext={text}
      style={[styles.track, { backgroundColor: color.line }]}
    >
      <Animated.View
        style={[
          styles.fill,
          {
            backgroundColor: color.brand,
            width: `${Math.max(4, part * 100)}%`,
            transitionProperty: "width",
            transitionDuration: calm ? 0 : motion.calm,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 8, borderRadius: 4, overflow: "hidden" },
  fill: { height: 8, borderRadius: 4 },
});
