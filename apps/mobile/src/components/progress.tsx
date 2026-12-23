import { StyleSheet, View } from "react-native";
import { useTheme } from "@/theme";

/** 0 to 1. Announced as a percentage. */
export function ProgressBar({ value }: { value: number }) {
  const { color } = useTheme();
  const part = Math.max(0, Math.min(1, value));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel="Progress"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(part * 100) }}
      style={[styles.track, { backgroundColor: color.line }]}
    >
      <View
        style={[
          styles.fill,
          { backgroundColor: color.brand, width: `${Math.max(4, part * 100)}%` },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 8, borderRadius: 4, overflow: "hidden" },
  fill: { height: 8, borderRadius: 4 },
});
