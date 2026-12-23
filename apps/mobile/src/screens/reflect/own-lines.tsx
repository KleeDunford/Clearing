import { history } from "@clearing/content/history";
import { putLineBack, takeOutLine } from "@clearing/core";
import type { DateKey, OwnLine, Reflection, SortSession } from "@clearing/core";
import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Icon, say, T, Tap } from "@/components";
import { commit, store } from "@/data";
import { GreyLink } from "@/screens/notebook/grey-link";
import { now } from "@/services/clock";
import { radius, space, useTheme } from "@/theme";

const words = history.takeOut;

/** The line taken out last, and the record it was in. That one can be put back. */
interface Taken {
  line: OwnLine;
  before: Reflection | SortSession;
}

/** Taking single lines out of a day, whichever day it was. */
export function useTakeOut(date: DateKey) {
  const [on, setOn] = useState(false);
  const [taken, setTaken] = useState<Taken | null>(null);
  return {
    on,
    taken,
    start: () => setOn(true),
    stop: () => {
      setOn(false);
      setTaken(null);
    },
    takeOut: (line: OwnLine) => {
      const data = store.getData();
      const before =
        line.in === "hardest" || line.in === "easier"
          ? data.sorts[line.id]
          : data.reflections[date];
      if (!before) return;
      setTaken({ line, before });
      say(words.taken);
      void commit(takeOutLine(data, date, line, now()));
    },
    putBack: () => {
      if (!taken) return;
      setTaken(null);
      say(words.back);
      void commit(putLineBack(store.getData(), taken.before, now()));
    },
  };
}
export type TakeOut = ReturnType<typeof useTakeOut>;

const same = (a: OwnLine, b: OwnLine) =>
  a.in === b.in && ("id" in a ? a.id : null) === ("id" in b ? b.id : null);

export const TakeOutContext = createContext<TakeOut | null>(null);

/** What a page shows: what is there, and the place of the line that was taken out last. */
export function useTakeOutList() {
  const taken = useContext(TakeOutContext)?.taken;
  return {
    was: (line: OwnLine) => !!taken && same(taken.line, line),
    with: <K extends "cameIn" | "wentOut">(which: K, now: Reflection[K]): Reflection[K] =>
      taken?.line.in === which && "cameIn" in taken.before ? taken.before[which] : now,
  };
}

/** One line of their own words, with an X next to it while they take lines out. */
export function Own({
  line,
  said,
  children,
}: {
  line: OwnLine;
  /** The words, for the name of the X. */
  said: string;
  children: ReactNode;
}) {
  const { color } = useTheme();
  const out = useContext(TakeOutContext);
  const { was } = useTakeOutList();
  // The words themselves are not said again: they wanted them gone.
  if (out && was(line))
    return (
      <View style={styles.taken}>
        <T as="small" tone="inkSoft">
          {words.taken}
        </T>
        <GreyLink label={words.putBack} onPress={out.putBack} />
      </View>
    );
  if (!out?.on) return children;
  return (
    <View style={styles.row}>
      <View style={styles.words}>{children}</View>
      <Tap
        onPress={() => out.takeOut(line)}
        accessibilityLabel={words.one(said)}
        style={[styles.x, { borderColor: color.lineStrong, backgroundColor: color.card }]}
      >
        <Icon name="x" color={color.ink} />
      </Tap>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start", gap: space.m },
  words: { flex: 1 },
  x: { alignItems: "center", justifyContent: "center", borderRadius: radius.pill, borderWidth: 1 },
  taken: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: space.m },
});
