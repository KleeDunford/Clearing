import { history } from "@clearing/content/history";
import { reflect } from "@clearing/content/reflect";
import { formatDate, saysQuiet, sortsOn } from "@clearing/core";
import type { Data, DateKey, Reflection } from "@clearing/core";
import { useRouter } from "expo-router";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { spoken, T, Tap } from "@/components";
import { Weather } from "@/components/art";
import { useData } from "@/data";
import { wentOutName } from "@/screens/reflect/names";
import { space, type, useTheme } from "@/theme";

/**
 * What a day is remembered by: their own sentence, then what came in and out. A kinder thought is
 * there only if they chose to read it again: people are hard on themselves in that box, and this is
 * a list to look through. It is always on the day's own page.
 */
export function wordsOf(data: Data, day: Reflection): { own: string; facts: string[] } {
  const own = day.learned || (day.keepThought ? day.reframe : "");
  const lines = [
    day.cameIn.length > 0 && history.cameIn(day.cameIn.map((t) => t.what)),
    day.wentOut.length > 0 && history.wentOut(day.wentOut.map((t) => wentOutName(data, t))),
    // "Out: things from …" says it already, for a pile that left the same day.
    ...sortsOn(data, day.id)
      .filter((s) => !day.wentOut.some((t) => t.sortId === s.id))
      .map((s) => history.sorted(Math.round(s.actualSeconds / 60), s.area)),
  ].filter((line) => line !== false);
  return { own, facts: lines.length || !saysQuiet(day) ? lines : own ? [] : [history.quiet] };
}

/** One day: the date in the margin, and beside it the words of that day. */
export function DayRow({ day, halfChanged }: { day: Reflection; halfChanged?: boolean }) {
  const { own, facts } = wordsOf(useData(), day);
  return (
    <Row
      date={day.id}
      own={own}
      lines={facts}
      quiet={!own && facts[0] === history.quiet}
      note={halfChanged ? history.open.halfChanged : undefined}
      rating={day.dayRating}
    />
  );
}

/** A day that can still be written: begun and left, or blank. */
export const OpenRow = ({ date, started }: { date: DateKey; started: boolean }) => (
  <Row date={date} note={started ? history.open.unfinished : history.open.blank} />
);

function Row({
  date,
  own,
  lines = [],
  quiet,
  note,
  rating,
}: {
  date: DateKey;
  own?: string;
  lines?: string[];
  /** Nothing was written there, so the line that says so stands back. */
  quiet?: boolean;
  /** Something to do about it, in the colour of what can be pressed. */
  note?: string;
  rating?: Reflection["dayRating"];
}) {
  const router = useRouter();
  const { color } = useTheme();
  const weather = rating ? reflect.day.ratings[rating] : null;
  return (
    <Tap
      onPress={() => router.push(`/reflect/${date}`)}
      accessibilityLabel={spoken(formatDate(date), own, ...lines, note, weather)}
      style={[styles.row, { borderBottomColor: color.line }]}
    >
      <Inside date={date} own={own} lines={lines} quiet={quiet} rating={rating}>
        {note ? (
          <T as="label" tone="brand" style={styles.note}>
            {note}
          </T>
        ) : null}
      </Inside>
    </Tap>
  );
}

/** For someone who has none yet. Not pressed, and not one of theirs. */
export function ExampleRow() {
  const { words, came } = history.empty.example;
  return (
    <View style={styles.row}>
      <Inside date="2027-01-12" own={words} lines={[history.cameIn(came)]} rating={4} />
    </View>
  );
}

function Inside({
  date,
  own,
  lines,
  quiet,
  rating,
  children,
}: {
  date: DateKey;
  own?: string;
  lines: string[];
  quiet?: boolean;
  rating?: Reflection["dayRating"];
  children?: ReactNode;
}) {
  const { textScale } = useTheme();
  // Every first line stands level with the number, whatever it is set in.
  const level = { lineHeight: type.heading.line * textScale };
  return (
    <>
      <View style={{ width: 44 * textScale }}>
        <T as="heading" accessibilityRole="none" style={level}>
          {Number(date.slice(8))}
        </T>
        <T as="small" tone="inkSoft">
          {formatDate(date, { weekday: "short" })}
        </T>
      </View>
      <View style={styles.words}>
        {own ? (
          <T as="written" numberOfLines={8} style={[{ fontSize: 20 * textScale }, level]}>
            {own}
          </T>
        ) : null}
        {lines.map((line, i) => (
          <T key={i} tone={quiet ? "inkSoft" : "ink"} style={own || i ? undefined : level}>
            {line}
          </T>
        ))}
        {children}
      </View>
      {rating ? <Weather day={rating} size={32} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: space.m,
    paddingVertical: space.m + 2,
    borderBottomWidth: 1,
    borderBottomColor: "transparent",
  },
  words: { flex: 1, gap: 2 },
  note: { paddingVertical: space.xs },
});
