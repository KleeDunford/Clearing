import { history } from "@clearing/content/history";
import { reflect } from "@clearing/content/reflect";
import { formatDate, ownWordsOn } from "@clearing/core";
import type { DateKey, LeftDay, Reflection } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Icon, spoken, T, Tap } from "@/components";
import { Weather } from "@/components/art";
import { useData } from "@/data";
import { space, type, useTheme } from "@/theme";
import { Facts, factsHeard, inList, leftFacts } from "./facts";
import type { DayFacts } from "./facts";

type Rating = Reflection["dayRating"];
const NONE: DayFacts = { cameIn: [], ordered: [], wentOut: [], lines: [] };
const weatherOf = (rating: Rating | undefined) => (rating ? reflect.day.ratings[rating] : null);

/**
 * One day: the date in the margin, and beside it what the day is remembered by, which is their own
 * sentence and then what came in and out. A kinder thought is there only if they chose to read it
 * again: people are hard on themselves in that box, and this is a list to look through.
 */
export const DayRow = ({ day }: { day: Reflection }) => (
  <Row date={day.id} own={ownWordsOn(day)} facts={inList(useData(), day)} rating={day.dayRating} />
);

interface NotWritten {
  date: DateKey;
  /** What left the house on it, if anything did. */
  left?: LeftDay;
}
/** A day that can still be written: begun and left, or blank. */
export function OpenRow({ date, left, started }: NotWritten & { started: boolean }) {
  const data = useData();
  return (
    <Row
      date={date}
      facts={left && leftFacts(data, left)}
      note={started ? history.open.unfinished : history.open.blank}
    />
  );
}
/** One that nobody looked back on, and on which something left the house. That is what it says. */
export const LeftRow = ({ left }: { left: LeftDay }) => (
  <Row date={left.date} facts={leftFacts(useData(), left)} />
);

function Row({
  date,
  own = "",
  facts = NONE,
  note,
  rating,
}: {
  date: DateKey;
  own?: string;
  facts?: DayFacts;
  /** Something to do about it, in the colour of what can be pressed. */
  note?: string;
  rating?: Rating;
}) {
  const router = useRouter();
  const { color } = useTheme();
  const heard = spoken(formatDate(date), own, ...factsHeard(facts), note, weatherOf(rating));
  return (
    <Tap
      onPress={() => router.push(`/reflect/${date}`)}
      accessibilityLabel={heard}
      style={[styles.row, { borderBottomColor: color.line }]}
    >
      <Inside date={date} own={own} facts={facts} rating={rating}>
        {note ? (
          <T as="label" tone="brand">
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
      <Inside date="2027-01-12" own={words} facts={{ ...NONE, cameIn: [came] }} rating={4} />
    </View>
  );
}

function Inside({
  date,
  own,
  facts,
  rating,
  children,
}: {
  date: DateKey;
  own: string;
  facts: DayFacts;
  rating?: Rating;
  children?: ReactNode;
}) {
  const { textScale } = useTheme();
  // The first line stands level with the number, whatever it is set in.
  const level = { lineHeight: type.heading.line * textScale };
  const lower = { paddingTop: ((type.heading.line - type.body.line) / 2) * textScale };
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
      <View style={[styles.words, own ? null : lower]}>
        {own ? (
          <T as="written" numberOfLines={8} style={[{ fontSize: 20 * textScale }, level]}>
            {own}
          </T>
        ) : null}
        <Facts {...facts} />
        {children}
      </View>
      {rating ? <Weather day={rating} size={32} /> : null}
    </>
  );
}

/** Days with nothing on them but the day: one line, or one line for all of them, which opens. */
export function QuietDays({ days }: { days: Reflection[] }) {
  const { color } = useTheme();
  const [open, setOpen] = useState(false);
  const [last, first] = [days[0]!, days.at(-1)!];
  if (last === first) return <QuietRow day={last} />;
  const { dates, said } = history.quietDays(Number(first.id.slice(8)), Number(last.id.slice(8)));
  return (
    <>
      <Tap
        onPress={() => setOpen(!open)}
        accessibilityLabel={spoken(dates, said)}
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        style={[styles.quiet, { borderBottomColor: color.line }]}
      >
        <View style={styles.dates}>
          <T as="heading" accessibilityRole="none">
            {dates}
          </T>
          <T tone="inkSoft">{said}</T>
        </View>
        <Icon name={open ? "chevron-up" : "chevron-down"} color={color.inkQuiet} />
      </Tap>
      {open ? days.map((day) => <QuietRow key={day.id} day={day} />) : null}
    </>
  );
}

function QuietRow({ day }: { day: Reflection }) {
  const router = useRouter();
  const { color, textScale } = useTheme();
  return (
    <Tap
      onPress={() => router.push(`/reflect/${day.id}`)}
      accessibilityLabel={spoken(formatDate(day.id), history.quietDay, weatherOf(day.dayRating))}
      style={[styles.quiet, { borderBottomColor: color.line }]}
    >
      <T as="heading" accessibilityRole="none" style={{ width: 44 * textScale }}>
        {Number(day.id.slice(8))}
      </T>
      <T tone="inkSoft" style={styles.words}>
        {history.quietDay}
      </T>
      {day.dayRating ? <Weather day={day.dayRating} size={32} /> : null}
    </Tap>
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
  quiet: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.m,
    paddingVertical: space.xs,
    borderBottomWidth: 1,
  },
  dates: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "baseline",
    columnGap: space.m,
  },
});
