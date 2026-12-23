import { patternWords } from "@clearing/content/patterns";
import {
  feelingsAround,
  guessVsReal,
  practiceOverTime,
  roomsOverTime,
  whatPulls,
  whenItComesIn,
} from "@clearing/core";
import type { Data, DateKey, Pattern } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { More, T } from "@/components";
import { space } from "@/theme";
import { helpfulThoughts } from "./helped";
import { readyParts } from "./when";

interface Waiting {
  title: string;
  /** What would make it appear. */
  line: string;
  /** How far off it is, so the nearest comes first. */
  left: number;
}

const NEAREST = 3;

/** Every picture that isn't ready, and the one thing each is waiting for. Nearest first. */
export function stillWaiting(data: Data, today: DateKey): Waiting[] {
  const { guess, when, pulls, helped, feelings, rooms, practice, waitingFor } = patternWords;
  const on = (title: string, pattern: Pattern<unknown>): Waiting[] =>
    pattern.ready ? [] : [{ title, line: waitingFor(pattern), left: pattern.need - pattern.have }];

  const parts = whenItComesIn(data, today);
  const lines = roomsOverTime(data);
  const nearestRoom = lines
    .flatMap(({ room, line }) => on(room.name, line))
    .sort((a, b) => a.left - b.left)[0];

  return [
    ...on(guess.title, guessVsReal(data)),
    ...(readyParts(parts).length
      ? (["weekday", "dayPart", "place", "route"] as const).flatMap((part) =>
          on(when[part].title, parts[part]),
        )
      : on(when.title, parts.weekday)),
    ...on(pulls.title, whatPulls(data, today, 90)),
    ...(helpfulThoughts(data).length ? [] : [{ title: helped.title, line: helped.empty, left: 1 }]),
    ...on(feelings.title, feelingsAround(data, today)),
    ...(lines.some(({ line }) => line.ready)
      ? []
      : [nearestRoom ?? { title: rooms.title, line: rooms.empty, left: 3 }]),
    ...on(practice.title, practiceOverTime(data)),
  ].sort((a, b) => a.left - b.left);
}

export function WaitingList({ items }: { items: Waiting[] }) {
  return (
    <View style={styles.list}>
      <Lines items={items.slice(0, NEAREST)} />
      {items.length > NEAREST && (
        <More label={patternWords.waiting.rest}>
          <Lines items={items.slice(NEAREST)} />
        </More>
      )}
    </View>
  );
}

function Lines({ items }: { items: Waiting[] }) {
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
