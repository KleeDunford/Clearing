import { history } from "@clearing/content/history";
import { formatDate } from "@clearing/core";
import type { Reflection } from "@clearing/core";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { T, Tap } from "@/components";
import { useData } from "@/data";
import { wentOutName } from "@/screens/reflect/names";
import { font, space, useTheme } from "@/theme";

/** One day: the date in the margin, and beside it a line or two of what was written. */
export function DayRow({ day }: { day: Reflection }) {
  const router = useRouter();
  const { color, textScale } = useTheme();
  const data = useData();
  const summary = history.summary({
    cameIn: day.cameIn.map((t) => t.what),
    wentOut: day.wentOut.map((t) => wentOutName(data, t)),
  });
  return (
    <Tap
      onPress={() => router.push(`/reflect/${day.id}`)}
      accessibilityLabel={[history.open(formatDate(day.id)), summary, day.reframe]
        .filter(Boolean)
        .join(". ")}
      style={[styles.row, { borderBottomColor: color.line }]}
    >
      <View style={{ width: 48 * textScale }}>
        <T as="heading" accessibilityRole="none">
          {Number(day.id.slice(8))}
        </T>
        <T as="small" tone="inkSoft">
          {formatDate(day.id, { weekday: "short" })}
        </T>
      </View>
      <View style={styles.words}>
        <T numberOfLines={4}>{summary}</T>
        {day.reframe ? (
          <T tone="inkSoft" numberOfLines={2} style={{ fontFamily: font.serifItalic }}>
            {day.reframe}
          </T>
        ) : null}
      </View>
    </Tap>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: space.m, paddingVertical: space.m + 2, borderBottomWidth: 1 },
  words: { flex: 1, gap: 2, justifyContent: "center" },
});
