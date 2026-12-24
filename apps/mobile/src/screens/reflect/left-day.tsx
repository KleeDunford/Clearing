import { history } from "@clearing/content/history";
import { reflect } from "@clearing/content/reflect";
import { leavingPlanOf, leftDay, unanswerLeaving, undoLeaving } from "@clearing/core";
import type { DateKey, LeavingPlan, LeftDay } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Icon, say, Screen, T, Tap } from "@/components";
import { commit, store, useData, useToday } from "@/data";
import { Margin, onLine } from "@/screens/history/facts";
import { GreyLink } from "@/screens/notebook/grey-link";
import { now } from "@/services/clock";
import { radius, size, space, useTheme } from "@/theme";
import { wentOutName } from "./names";
import { dateName } from "./when";

const words = history.takeOut;
type Line = LeftDay["wentOut"][number];

/**
 * A day nobody looked back on, and on which something left the house: that, and nothing else. A line
 * that isn't true can be taken out here as on any day, and then the thing waits again.
 */
export function LeftDayPage({ date }: { date: DateKey }) {
  const router = useRouter();
  const today = useToday();
  const data = useData();
  const is = leftDay(data, date);
  /** The lines as they were when they began to take some out. */
  const [taking, setTaking] = useState<Line[] | null>(null);
  /** What each one was before that. */
  const [out, setOut] = useState<ReadonlyMap<string, LeavingPlan>>(new Map());
  const lines = taking ?? is?.wentOut ?? [];
  const leave = () => router.dismissTo("/history");

  const takeOut = (line: Line) => {
    const plan = leavingPlanOf(store.getData(), line.ref);
    if (!plan) return;
    setOut(new Map(out).set(line.id, plan));
    say(words.taken);
    void commit(unanswerLeaving(store.getData(), line.ref, null, now()));
  };
  const putBack = (line: Line) => {
    const plan = out.get(line.id);
    if (!plan) return;
    setOut(new Map([...out].filter(([id]) => id !== line.id)));
    say(words.back);
    void commit(undoLeaving(store.getData(), line.ref, plan, now()));
  };
  const done = () => {
    // With nothing on it any more it isn't one of the days.
    if (!is) return leave();
    setTaking(null);
    setOut(new Map());
  };

  return (
    <Screen
      back
      backTo="/history"
      footer={
        taking ? (
          <>
            <T as="small" tone="inkSoft">
              {words.help}
            </T>
            <Button label={words.done} onPress={done} />
          </>
        ) : undefined
      }
    >
      <T as="title" style={styles.date}>
        {dateName(date, today)}
      </T>
      <Margin label={history.wentOut}>
        {lines.map((line) => {
          const name = onLine(wentOutName(data, line));
          const how = line.way && reflect.wentOut.waySaid[line.way];
          return (
            <OutLine
              key={line.id}
              said={name}
              taking={!!taking}
              isOut={out.has(line.id)}
              onTakeOut={() => takeOut(line)}
              onPutBack={() => putBack(line)}
            >
              {name}
              {how ? <T tone="inkSoft">{`, ${how}`}</T> : null}
            </OutLine>
          );
        })}
      </Margin>
      {taking ? null : <GreyLink label={words.button} onPress={() => setTaking(lines)} />}
    </Screen>
  );
}

/** One line of the day, with an X next to it while they take lines out: as on the page of any day. */
function OutLine({
  said,
  taking,
  isOut,
  onTakeOut,
  onPutBack,
  children,
}: {
  said: string;
  taking: boolean;
  isOut: boolean;
  onTakeOut: () => void;
  onPutBack: () => void;
  children: ReactNode;
}) {
  const { color } = useTheme();
  if (!taking) return <T>{children}</T>;
  if (isOut)
    return (
      <View style={styles.taken}>
        <T as="small" tone="inkSoft">
          {words.taken}
        </T>
        <GreyLink label={words.putBack} onPress={onPutBack} />
      </View>
    );
  return (
    <View style={styles.row}>
      <T style={styles.words}>{children}</T>
      <Tap
        onPress={onTakeOut}
        accessibilityLabel={words.one(said)}
        style={[styles.x, { borderColor: color.lineStrong, backgroundColor: color.card }]}
      >
        <Icon name="x" color={color.ink} />
      </Tap>
    </View>
  );
}

const styles = StyleSheet.create({
  date: { marginBottom: space.s },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: space.m,
    minHeight: size.target + space.s,
  },
  words: { flex: 1 },
  x: { alignItems: "center", justifyContent: "center", borderRadius: radius.pill, borderWidth: 1 },
  taken: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: space.m },
});
