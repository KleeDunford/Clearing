import {
  addDays,
  answerLeaving,
  asksWhichDay,
  leavingPlanOf,
  leftOnDay,
  leftSince,
  moveLeaving,
  undoLeaving,
} from "@clearing/core";
import type { Change, Data, DateKey, Leaving, Ms } from "@clearing/core";
import { leavingName, leavingWords } from "@clearing/content/sort";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, DayPicker, Sheet } from "@/components";
import { store, useToday } from "@/data";
import { now } from "@/services/clock";
import { space, useRoom } from "@/theme";

type Rule = (data: Data, now: Ms) => Change[];
/** What they said about it: what to write down, what to say back once, and the way to take it back. */
export interface LeavingSaid {
  label: string;
  said: string;
  rule: Rule;
  undo: Rule;
}

/**
 * The answers to "Are the jars and lids gone?", wherever it is asked: on Today, on What's waiting, on
 * the page of a Maybe box. They work before its day as well, without "Not today". Whoever shows them
 * commits `rule`, says `said` in place of them, and offers `undo`.
 */
export function LeavingAnswers({
  it,
  onAnswer,
}: {
  it: Leaving;
  onAnswer: (answer: LeavingSaid) => void;
}) {
  const today = useToday();
  const narrow = useRoom().width < 300;
  const [asking, setAsking] = useState<"which" | "move" | null>(null);
  const { many } = leavingName(it);
  const words = leavingWords.answers(many);
  const { said, whichDay, anotherDay } = leavingWords;
  const ref = { from: it.from, id: it.id };

  const answer = (label: string, back: string, rule: Rule) => {
    const before = leavingPlanOf(store.getData(), ref);
    setAsking(null);
    onAnswer({
      label,
      said: back,
      rule,
      undo: (data, at) => undoLeaving(data, ref, before, at),
    });
  };
  const left = (day: DateKey) =>
    answer(words.gone, said.gone(day, today), (data, at) => leftOnDay(data, ref, day, at));
  const move = (day: DateKey) =>
    answer(words.another, said.moved(day, today), (data, at) => moveLeaving(data, ref, day, at));

  const pair = [
    {
      label: words.gone,
      onPress: () => (asksWhichDay(store.getData(), ref, now()) ? setAsking("which") : left(today)),
    },
    ...(it.plan.when <= today
      ? [
          {
            label: words.notToday,
            onPress: () =>
              answer(words.notToday, said.notToday, (data, at) =>
                answerLeaving(data, ref, "tomorrow", at),
              ),
          },
        ]
      : []),
  ];
  const quiet = [
    { label: words.another, onPress: () => setAsking("move") },
    {
      label: words.keep,
      onPress: () =>
        answer(words.keep, said.keep(many), (data, at) => answerLeaving(data, ref, "kept", at)),
    },
  ];
  const yesterday = addDays(today, -1);
  const since = leftSince(store.getData(), ref) ?? today;
  const wentYesterday = since <= yesterday;
  return (
    <View>
      <View style={narrow ? styles.under : styles.beside}>
        {pair.map((button) => (
          <Button key={button.label} kind="secondary" {...button} style={!narrow && styles.fill} />
        ))}
      </View>
      <View style={styles.quiet}>
        {quiet.map((button) => (
          <Button key={button.label} kind="quiet" {...button} style={styles.link} />
        ))}
      </View>
      <DaySheet
        open={asking === "which"}
        onClose={() => setAsking(null)}
        title={whichDay.title}
        days={[
          { label: whichDay.today, day: today },
          ...(wentYesterday ? [{ label: whichDay.yesterday, day: yesterday }] : []),
        ]}
        other={since < yesterday ? whichDay.other : null}
        min={since}
        max={today}
        save={whichDay.save}
        onPick={left}
      />
      <DaySheet
        open={asking === "move"}
        onClose={() => setAsking(null)}
        title={anotherDay.title}
        days={[
          { label: anotherDay.tomorrow, day: addDays(today, 1) },
          { label: anotherDay.week, day: addDays(today, 7) },
        ]}
        other={anotherDay.own}
        min={today}
        save={anotherDay.save}
        onPick={move}
      />
    </View>
  );
}

/** A day in one press, or any other from a month. */
function DaySheet({
  open,
  onClose,
  title,
  days,
  other,
  min,
  max,
  save,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  days: { label: string; day: DateKey }[];
  /** Null where the days above are all there are. */
  other: string | null;
  min: DateKey;
  max?: DateKey;
  save: string;
  onPick: (day: DateKey) => void;
}) {
  const [own, setOwn] = useState<DateKey | null>(null);
  const start = max ?? days[0]!.day;
  const close = (then: () => void) => {
    setOwn(null);
    then();
  };
  return (
    <Sheet
      open={open}
      onClose={() => close(onClose)}
      title={title}
      buttons={
        own ? (
          <Button label={save} onPress={() => close(() => onPick(own))} />
        ) : (
          <>
            {days.map(({ label, day }) => (
              <Button key={label} kind="secondary" label={label} onPress={() => onPick(day)} />
            ))}
            {other ? <Button kind="secondary" label={other} onPress={() => setOwn(start)} /> : null}
          </>
        )
      }
    >
      {own ? <DayPicker label={title} min={min} max={max} value={own} onChange={setOwn} /> : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  under: { gap: space.s },
  beside: { flexDirection: "row", gap: space.s },
  fill: { flex: 1, paddingHorizontal: space.s },
  // Its buttons bring air of their own.
  quiet: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    columnGap: space.xl,
    marginBottom: -10,
  },
  link: { minHeight: 48, paddingHorizontal: space.xs, paddingVertical: space.s },
});
