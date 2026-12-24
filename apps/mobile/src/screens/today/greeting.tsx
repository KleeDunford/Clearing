import { formatDate } from "@clearing/core";
import type { DateKey } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { T } from "@/components";
import { space, useRoom } from "@/theme";
import { HelpCorner } from "./links";

/** The top of Today, like a diary: the date, a greeting and one line. Help sits in the corner. */
export function Greeting({
  date,
  title,
  line,
  always,
}: {
  date: DateKey;
  title: string;
  line: string;
  /** Nothing on the page matters more, so the line stays on a small screen too. */
  always?: boolean;
}) {
  // On a small screen, or with big words, the one thing to do comes sooner than a kind word.
  const roomy = useRoom().height >= 600;
  return (
    <View style={styles.greeting}>
      <View style={styles.top}>
        <T as="small" tone="inkQuiet" style={styles.date}>
          {/* When it needs two lines, the number stays with its month. */}
          {formatDate(date).replace(/ (?=\d+$)/, "\u00a0")}
        </T>
        <HelpCorner />
      </View>
      <T as="display">{title}</T>
      {roomy || always ? <T tone="inkSoft">{line}</T> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  greeting: { gap: space.xs },
  top: { flexDirection: "row", alignItems: "center", gap: space.s },
  date: { flex: 1 },
});
