import { patternWords } from "@clearing/content/patterns";
import { feelingsAround, guessVsReal, whatPulls, whenItComesIn } from "@clearing/core";
import type { Data, DateKey, Pattern } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { T } from "@/components";
import { space } from "@/theme";

interface Waiting {
  title: string;
  /** What would make it appear. */
  line: string;
  /** How far off it is, so the nearest comes first. */
  left: number;
}

/** The three nearest are plenty to read about what isn't there yet. */
const NEAREST = 3;

/** What has too few notes to say anything yet, and what each is waiting for. Nearest first. */
export function stillWaiting(data: Data, today: DateKey): Waiting[] {
  const { topics, waitingFor } = patternWords;
  const on = (title: string, pattern: Pattern<unknown>): Waiting[] =>
    pattern.ready ? [] : [{ title, line: waitingFor(pattern), left: pattern.need - pattern.have }];
  const when = whenItComesIn(data, today);
  return [
    ...on(topics.guess, guessVsReal(data)),
    ...on(topics.place, when.place),
    ...on(topics.weekday, when.weekday),
    ...on(topics.dayPart, when.dayPart),
    ...on(topics.belief, whatPulls(data, today)),
    ...on(topics.feeling, feelingsAround(data, today)),
  ]
    .sort((a, b) => a.left - b.left)
    .slice(0, NEAREST);
}

export function WaitingList({ items }: { items: Waiting[] }) {
  return (
    <View style={styles.list}>
      {items.map(({ title, line }) => (
        <View key={title}>
          <T as="strong">{title}</T>
          <T tone="inkSoft">{line}</T>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ list: { gap: space.l } });
