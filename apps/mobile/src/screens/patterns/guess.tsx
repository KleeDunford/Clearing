import { patternWords } from "@clearing/content/patterns";
import type { DateKey, GuessVsReal } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Icon, T, Tap } from "@/components";
import { radius, space, useTheme } from "@/theme";
import { Chart } from "./charts/chart";
import { GuessChart, KeyMark } from "./charts/guess-chart";
import { dayName } from "./dates";
import { Section } from "./section";

const words = patternWords.guess;
const KINDS = ["guess", "peak", "end"] as const;

/** The picture that changes minds: how hard they thought it would be, and how hard it was. */
export function GuessSection({
  pattern,
  today,
  countSaid,
}: {
  pattern: GuessVsReal;
  today: DateKey;
  /** The headline already says how many were easier. */
  countSaid: boolean;
}) {
  const { color } = useTheme();
  const { sessions } = pattern;
  const [picked, setPicked] = useState<string | null>(null);
  const found = sessions.findIndex((s) => s.id === picked);
  const shown = found < 0 ? sessions.length - 1 : found;
  const session = sessions[shown]!;
  const show = (i: number) => setPicked(sessions[i]!.id);
  const arrow = (to: number, icon: "chevron-left" | "chevron-right", label: string) => {
    const off = to < 0 || to >= sessions.length;
    return (
      <Tap onPress={() => show(to)} disabled={off} accessibilityLabel={label} style={styles.arrow}>
        <Icon name={icon} color={color.brand} />
      </Tap>
    );
  };
  return (
    <Section title={words.title} summary={words.summary(pattern, countSaid)}>
      <T as="small" tone="inkSoft">
        {words.about}
      </T>
      <Chart
        rows={sessions.map((s) => words.row({ ...s, date: dayName(s.journalDate, today) }))}
        draw={(width) => (
          <GuessChart sessions={sessions} shown={shown} onPick={show} width={width} />
        )}
      >
        <View style={[styles.about, { backgroundColor: color.brandWash }]}>
          <View style={styles.head}>
            {arrow(shown - 1, "chevron-left", words.earlier)}
            <View style={styles.name} accessibilityLiveRegion="polite">
              <T as="strong" center>
                {session.area || words.noArea}
              </T>
              <T as="small" tone="inkSoft" center>
                {dayName(session.journalDate, today)}
              </T>
            </View>
            {arrow(shown + 1, "chevron-right", words.later)}
          </View>
          <View style={styles.key}>
            {KINDS.map((kind) => (
              <View key={kind} style={styles.line}>
                <KeyMark kind={kind} />
                <T style={styles.kind}>{words.series[kind]}</T>
                <T as="strong">{session[kind] ?? words.notRated}</T>
              </View>
            ))}
          </View>
        </View>
      </Chart>
    </Section>
  );
}

const styles = StyleSheet.create({
  about: { borderRadius: radius.card, paddingBottom: space.l, gap: space.s },
  head: { flexDirection: "row", alignItems: "center", minHeight: 64, paddingTop: space.xs },
  arrow: { alignItems: "center", justifyContent: "center" },
  name: { flex: 1 },
  key: { paddingHorizontal: space.l, gap: space.xs },
  line: { flexDirection: "row", alignItems: "center", gap: space.m },
  kind: { flex: 1 },
});
