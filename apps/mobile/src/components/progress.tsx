import { kitWords } from "@clearing/content/kit";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { motion, useTheme } from "@/theme";

/** 0 to 1. Announced as a percentage. Nothing out of nothing (0 / 0) counts as 0. */
export function ProgressBar({ value }: { value: number }) {
  const { calm, color } = useTheme();
  const part = Math.max(0, Math.min(1, value || 0));
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={kitWords.progress}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(part * 100) }}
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
