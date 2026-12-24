import { checkInWords } from "@clearing/content/check-in";
import type { CheckInAnswerChange, CheckInSays, DateKey } from "@clearing/core";
import type { ComponentType, ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { List, Section, Sections, T } from "@/components";
import { gap, space, useTheme } from "@/theme";
import { dayName, monthName } from "../patterns/dates";

const { changed: words, questions } = checkInWords;

export type Changed = CheckInSays["changed"];

/**
 * What they said then and what they say now, question by question. Their own sentences say how much,
 * so there is no score, and what got harder is there as plainly as what got easier.
 */
export function Changes({ questions: all, since }: Changed & { since: string }) {
  const having = (change: CheckInAnswerChange["change"]) => all.filter((q) => q.change === change);
  const [easier, harder, same] = [having("easier"), having("harder"), having("same")];
  if (!easier.length && !harder.length) return <T>{words.none(since)}</T>;
  return (
    <Sections>
      {easier.length ? <Moved title={words.easier} changes={easier} /> : null}
      {harder.length ? <Moved title={words.harder} changes={harder} note={words.kind} /> : null}
      {same.length ? (
        <Section title={words.same}>
          <T>{same.map((q) => questions[q.id].name).join(", ")}</T>
        </Section>
      ) : null}
    </Sections>
  );
}

/** What else moved, a sentence each: since the last time, when that wasn't long ago, and the first. */
export function Also({
  also,
  today,
  Part = Section,
}: {
  also: CheckInSays["also"];
  today: DateKey;
  Part?: ComponentType<{ title: string; children: ReactNode }>;
}) {
  return also.map((part) => (
    <Part key={part.since} title={words.title(dayName(part.since, today))}>
      <Sentences {...part} today={today} />
    </Part>
  ));
}

/** "You have more room to live in than in December." */
export function Sentences({
  since,
  questions: moved,
  today,
}: CheckInSays["also"][number] & { today: DateKey }) {
  return moved.map(({ id, change }) =>
    change === "same" ? null : (
      <T key={id}>{questions[id].change[change](monthName(since, today))}</T>
    ),
  );
}

function Moved({
  title,
  changes,
  note,
}: {
  title: string;
  changes: CheckInAnswerChange[];
  note?: string;
}) {
  return (
    <Section title={title}>
      <List style={styles.list}>
        {changes.map((q) => (
          <Change key={q.id} {...q} />
        ))}
      </List>
      {note ? (
        <T as="small" tone="inkSoft">
          {note}
        </T>
      ) : null}
    </Section>
  );
}

function Change({ id, from, to }: CheckInAnswerChange) {
  const { color } = useTheme();
  const { name, answers } = questions[id];
  return (
    <View style={[styles.change, { borderTopColor: color.line }]}>
      <T as="strong">{name}</T>
      <Said when={words.then} text={answers[from]} />
      <Said when={words.now} text={answers[to]} now />
    </View>
  );
}

function Said({ when, text, now }: { when: string; text: string; now?: boolean }) {
  const { textScale } = useTheme();
  return (
    <View style={styles.said}>
      <T as="small" tone="inkSoft" style={[styles.when, { width: 46 * textScale }]}>
        {when}
      </T>
      <T tone={now ? "ink" : "inkSoft"} style={styles.words}>
        {text}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 0 },
  change: { gap: gap.overTitle, paddingVertical: space.m, borderTopWidth: 1 },
  said: { flexDirection: "row", gap: space.s },
  when: { paddingTop: 2 },
  words: { flex: 1 },
});
