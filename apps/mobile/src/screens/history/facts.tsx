import { history, onItsLine } from "@clearing/content/history";
import { notebookWords } from "@clearing/content/notebook";
import { reflect } from "@clearing/content/reflect";
import {
  isOrdered,
  leftThere,
  lookBackFor,
  notesOn,
  onlyStarted,
  ownWordsOn,
  saysQuiet,
  saysSort,
  sortsOn,
} from "@clearing/core";
import type {
  Data,
  DayNote,
  LeftDay,
  Reflection,
  ReflectionDraft,
  SortSession,
} from "@clearing/core";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { T } from "@/components";
import { wentOutName } from "@/screens/reflect/names";
import { space, type, useRoom, useTheme } from "@/theme";

/** In and out are written one way wherever a day is read: a list, a card, its own page. */
export const onLine = (name: string) => onItsLine(name.trim()) || reflect.unnamed;

/** What they wanted that day and left where it was. Blank when there was nothing. */
export function leftLine(data: Data, day: ReflectionDraft): string {
  const { known, others } = leftThere(data, day);
  const names = known.map((p) => p.item.trim()).filter(Boolean);
  const rest = others + known.length - names.length;
  return names.length + rest > 0 ? history.leftThere(names, rest) : "";
}
export const sortedLine = (sort: SortSession) =>
  onlyStarted(sort)
    ? history.started(sort.area)
    : history.sorted(Math.floor(sort.actualSeconds / 60), sort.area);
/** What else they did that day: a memory, a step for a room or their safety, a letter, a box. */
export const noteLine = (data: Data, note: DayNote): string =>
  history.note(note, "roomId" in note ? data.rooms[note.roomId]?.name : undefined);
/** Everything the app knows of a day beside what came in and went out, a sentence each, once. */
export const linesOf = (data: Data, day: ReflectionDraft): string[] => [
  ...new Set(
    [
      ...notesOn(data, day).map((note) => noteLine(data, note)),
      ...sortsOn(data, day.id)
        .filter((sort) => saysSort(day, sort))
        .map(sortedLine),
      leftLine(data, day),
    ].filter(Boolean),
  ),
];

/** What is in the house since that day, and what they bought in an online store and isn't yet. */
export function inAndOrdered(data: Data, { cameIn, arrived = [] }: ReflectionDraft) {
  return {
    cameIn: cameIn.filter((thing) => !isOrdered(data, thing)),
    ordered: cameIn.filter((thing) => isOrdered(data, thing)),
    arrived,
  };
}

/** `feelings` in the words of the page that asked. */
export const feltLine = ({ feelings }: Reflection) =>
  feelings.length ? history.day.felt(feelings.map((f) => reflect.felt.feelings[f])) : "";

/**
 * For a day with nothing else on it. That nothing came in or went out is only said by somebody who
 * was asked: the short look-back doesn't, and neither does the one for a family.
 */
export function quietLine(data: Data, day: Reflection): string {
  if (!saysQuiet(day)) return "";
  const { short, forAnother } = lookBackFor(data);
  return short || forAnother ? history.quietDay : history.quiet;
}

export interface DayFacts {
  cameIn: string[];
  ordered: string[];
  wentOut: string[];
  /** Whatever else there was, each a sentence. */
  lines: string[];
}

/** What there was on a day, beside their own words. */
export function factsOf(data: Data, day: Reflection): DayFacts {
  const lines = linesOf(data, day);
  const { cameIn, ordered, arrived } = inAndOrdered(data, day);
  return {
    cameIn: short([...cameIn, ...arrived].map((t) => onLine(t.what))),
    ordered: short(ordered.map((t) => onLine(t.what))),
    wentOut: short(day.wentOut.map((t) => onLine(wentOutName(data, t)))),
    lines: lines.length > LINES + 1 ? [...lines.slice(0, LINES), history.more] : lines,
  };
}
/** A long day is whole on its own page. "And more" stands for two lines at least. */
const LINES = 4;

/**
 * The same in a list of days. A day that has none of it says how they were, or that something is
 * written on it. Only an empty one says that nothing came in or went out.
 */
export function inList(data: Data, day: Reflection): DayFacts {
  const facts = factsOf(data, day);
  if (Object.values(facts).some((some) => some.length) || ownWordsOn(day)) return facts;
  // A thought they didn't keep waits on its own page.
  const said = feltLine(day) || (day.reframe ? notebookWords.covered : quietLine(data, day));
  return { ...facts, lines: said ? [said] : [] };
}

/** A day without a look-back, and with something that left the house on it. */
export const leftFacts = (data: Data, { wentOut }: LeftDay): DayFacts => ({
  cameIn: [],
  ordered: [],
  wentOut: short(wentOut.map((t) => onLine(wentOutName(data, t)))),
  lines: [],
});

/** Three names at most, and one that has none is said once. */
function short(names: string[]): string[] {
  const all = [...new Set(names)];
  return all.length > 3 ? [...all.slice(0, 3), history.more] : all;
}

/** The same for a screen reader. */
export const factsHeard = ({ cameIn, ordered, wentOut, lines }: DayFacts): string[] => [
  ...(cameIn.length ? [`${history.cameIn}: ${cameIn.join(", ")}`] : []),
  ...(ordered.length ? [`${history.ordered}: ${ordered.join(", ")}`] : []),
  ...(wentOut.length ? [`${history.wentOut}: ${wentOut.join(", ")}`] : []),
  ...lines,
];

export function Facts({ cameIn, ordered, wentOut, lines }: DayFacts) {
  const wide = ordered.length > 0;
  const beside = (label: string, things: string[]) =>
    things.length ? (
      <Margin label={label} wide={wide}>
        {things.map((thing) => (
          <T key={thing}>{thing}</T>
        ))}
      </Margin>
    ) : null;
  return (
    <>
      {beside(history.cameIn, cameIn)}
      {beside(history.ordered, ordered)}
      {beside(history.wentOut, wentOut)}
      {lines.map((line) => (
        <T key={line}>{line}</T>
      ))}
    </>
  );
}

/**
 * "In" and "Out" stand in the margin, and the things beside them. With large words on a small phone
 * there is no margin to spare, and they stand over them. `wide` on a day that has "Ordered" too, so
 * that the things stay under each other.
 */
export function Margin({
  label,
  wide,
  children,
}: {
  label: string;
  wide?: boolean;
  children: ReactNode;
}) {
  const { textScale } = useTheme();
  const width = wide ? 72 : 34;
  const beside = useRoom().width >= NARROW + width - 34;
  return (
    <View style={beside && styles.margin}>
      <T
        as="label"
        tone="inkSoft"
        style={{
          width: beside ? width * textScale : undefined,
          lineHeight: type.body.line * textScale,
        }}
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
