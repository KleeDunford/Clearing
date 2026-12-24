import { history, onItsLine } from "@clearing/content/history";
import { reflect } from "@clearing/content/reflect";
import { leftThere, ownWordsOn, saysQuiet, sortsOn } from "@clearing/core";
import type { Data, Reflection, SortSession } from "@clearing/core";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { T } from "@/components";
import { wentOutName } from "@/screens/reflect/names";
import { space, type, useRoom, useTheme } from "@/theme";

/** In and out are written one way wherever a day is read: a list, a card, its own page. */
export const onLine = (name: string) => onItsLine(name.trim()) || reflect.unnamed;

/** What they wanted that day and left where it was. Blank when there was nothing. */
export function leftLine(data: Data, day: Reflection): string {
  const { known, others } = leftThere(data, day);
  const names = known.map((p) => p.item.trim()).filter(Boolean);
  const rest = others + known.length - names.length;
  return names.length + rest > 0 ? history.leftThere(names, rest) : "";
}
export const sortedLine = (sort: SortSession) =>
  history.sorted(Math.floor(sort.actualSeconds / 60), sort.area);

/** `feelings` in the words of the page that asked. */
export const feltLine = ({ feelings }: Reflection) =>
  feelings.length ? history.day.felt(feelings.map((f) => reflect.felt.feelings[f])) : "";

export interface DayFacts {
  cameIn: string[];
  wentOut: string[];
  /** Whatever else there was, each a sentence. */
  lines: string[];
}

/** The day without their own sentence, short enough for a list of days. */
export function factsOf(data: Data, day: Reflection): DayFacts {
  const cameIn = short(day.cameIn.map((t) => onLine(t.what)));
  const wentOut = short(day.wentOut.map((t) => onLine(wentOutName(data, t))));
  const lines = [
    leftLine(data, day),
    // "Out: Some things from …" says it already, for a pile that left the same day.
    ...sortsOn(data, day.id)
      .filter((s) => !day.wentOut.some((t) => t.sortId === s.id))
      .map(sortedLine),
  ].filter(Boolean);
  if (cameIn.length + wentOut.length + lines.length || ownWordsOn(day))
    return { cameIn, wentOut, lines };
  const felt = feltLine(day);
  return { cameIn, wentOut, lines: felt ? [felt] : saysQuiet(day) ? [history.quiet] : [] };
}

/** Three names at most, and one that has none is said once. */
function short(names: string[]): string[] {
  const all = [...new Set(names)];
  return all.length > 3 ? [...all.slice(0, 3), history.more] : all;
}

/** The same for a screen reader. */
export const factsHeard = ({ cameIn, wentOut, lines }: DayFacts): string[] => [
  ...(cameIn.length ? [`${history.cameIn}: ${cameIn.join(", ")}`] : []),
  ...(wentOut.length ? [`${history.wentOut}: ${wentOut.join(", ")}`] : []),
  ...lines,
];

export function Facts({ cameIn, wentOut, lines }: DayFacts) {
  const names = (things: string[]) => things.map((thing) => <T key={thing}>{thing}</T>);
  return (
    <>
      {cameIn.length ? <Margin label={history.cameIn}>{names(cameIn)}</Margin> : null}
      {wentOut.length ? <Margin label={history.wentOut}>{names(wentOut)}</Margin> : null}
      {lines.map((line) => (
        <T key={line}>{line}</T>
      ))}
    </>
  );
}

/**
 * "In" and "Out" stand in the margin, and the things beside them. With large words on a small phone
 * there is no margin to spare, and they stand over them.
 */
export function Margin({ label, children }: { label: string; children: ReactNode }) {
  const { textScale } = useTheme();
  const beside = useRoom().width >= NARROW;
  return (
    <View style={beside && styles.margin}>
      <T
        as="label"
        tone="inkSoft"
        style={{ width: 34 * textScale, lineHeight: type.body.line * textScale }}
      >
        {label}
      </T>
      <View style={[styles.things, beside && styles.words]}>{children}</View>
    </View>
  );
}

const NARROW = 310;

const styles = StyleSheet.create({
  margin: { flexDirection: "row", gap: space.s },
  things: { gap: 2 },
  words: { flex: 1 },
});
