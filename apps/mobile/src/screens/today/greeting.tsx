import { formatDate } from "@clearing/core";
import type { DateKey } from "@clearing/core";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { T } from "@/components";
import { gap } from "@/theme";
import { HelpCorner } from "./links";

/** The top of Today, like a diary: the date and a greeting. Help sits in the corner. */
export function Greeting({
  date,
  when = formatDate(date),
  title,
  line,
  children,
}: {
  date: DateKey;
  /** In place of the date: after midnight it is still the night before. */
  when?: string;
  title: string;
  /** A kind word, on a day that asks for one. */
  line?: string;
  children?: ReactNode;
}) {
  return (
    <View style={styles.greeting}>
      <View style={styles.top}>
        <T as="small" tone="inkQuiet" style={styles.date}>
          {/* When it needs two lines, the number stays with its month. */}
          {when.replace(/ (?=\d+$)/, "\u00a0")}
        </T>
        <HelpCorner />
      </View>
      <T as="display">{title}</T>
      {line ? <T tone="inkSoft">{line}</T> : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  greeting: { gap: gap.overTitle },
  top: { flexDirection: "row", alignItems: "center", gap: gap.under },
  date: { flex: 1 },
});
