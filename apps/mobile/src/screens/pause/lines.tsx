import { StyleSheet, View } from "react-native";
import { T } from "@/components";
import { space, type, useTheme } from "@/theme";

/** A short list on the paper, each line with a small ink mark. */
export function Lines({ lines }: { lines: readonly string[] }) {
  const { color, textScale } = useTheme();
  return (
    <View role="list" style={styles.list}>
      {lines.map((line) => (
        <View key={line} role="listitem" style={styles.row}>
          <View style={[styles.mark, { height: type.body.line * textScale }]}>
            <View style={[styles.dot, { backgroundColor: color.brand }]} />
          </View>
          <T style={styles.text}>{line}</T>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.s },
  row: { flexDirection: "row", gap: space.m },
  mark: { justifyContent: "center" },
  dot: { width: 7, height: 7, borderRadius: 4 },
  text: { flex: 1 },
});
