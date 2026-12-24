import { history } from "@clearing/content/history";
import { dayBefore, lineKey, sentencesOf, takeOutLines, waitsAgain } from "@clearing/core";
import type { DateKey, DayBefore, OwnLine } from "@clearing/core";
import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Icon, say, T, Tap } from "@/components";
import { commit, store } from "@/data";
import { GreyLink } from "@/screens/notebook/grey-link";
import { now } from "@/services/clock";
import { radius, size, space, useTheme } from "@/theme";

const words = history.takeOut;

/**
 * Taking single lines out of a day, whichever day it was. Until they press Done, the page is the day
 * as it was, and every line they took out can be put back where it stood.
 */
export function useTakeOut(date: DateKey) {
  const [before, setBefore] = useState<DayBefore | null>(null);
  const [lines, setLines] = useState<OwnLine[]>([]);
  const change = (next: OwnLine[], said: () => string) => {
    if (!before) return;
    setLines(next);
    void commit(takeOutLines(store.getData(), before, next, now()));
    say(said());
  };
  const without = (line: OwnLine) => lines.filter((l) => lineKey(l) !== lineKey(line));
  return {
    /** The day as it was when they began, or null when they aren't. */
    before,
    isOut: (line: OwnLine) => without(line).length < lines.length,
    start: () => setBefore(dayBefore(store.getData(), date)),
    stop: () => {
      setBefore(null);
      setLines([]);
    },
    takeOut: (line: OwnLine) => change([...without(line), line], () => takenSaid(line)),
    putBack: (line: OwnLine) => change(without(line), () => words.back),
  };
}
export type TakeOut = ReturnType<typeof useTakeOut>;

/** What was planned to leave, or was bought after waiting, waits again once no line says so. */
const takenSaid = (line: OwnLine) =>
  (line.in === "wentOut" || line.in === "cameIn") && waitsAgain(store.getData(), line.id)
    ? words.waits
    : words.taken;

export const TakeOutContext = createContext<TakeOut | null>(null);

/** One line of the day, with an X next to it while they take lines out. */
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
  if (!out?.before) return children;
  // The words themselves are not said again: they wanted them gone.
  if (out.isOut(line))
    return (
      <View style={styles.taken}>
        <T as="small" tone="inkSoft">
          {takenSaid(line)}
        </T>
        <GreyLink label={words.putBack} onPress={() => out.putBack(line)} />
      </View>
    );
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

/** Something they wrote: whole to read, and sentence by sentence while they take lines out. */
export function OwnText({
  text,
  line,
  children,
}: {
  text: string;
  line: (at: number) => OwnLine;
  /** How it is set. */
  children: (text: string) => ReactNode;
}) {
  const out = useContext(TakeOutContext);
  if (!out?.before) return children(text);
  return sentencesOf(text).map((sentence, at) =>
    sentence.trim() ? (
      <Own key={at} line={line(at)} said={sentence.trim()}>
        {children(sentence.trim())}
      </Own>
    ) : null,
  );
}

const styles = StyleSheet.create({
  // The buttons of two short lines don't touch.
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
