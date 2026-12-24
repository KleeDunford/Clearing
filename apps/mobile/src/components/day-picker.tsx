import { kitWords } from "@clearing/content/kit";
import { addDays, dayNumber, formatDate, weekdayOf } from "@clearing/core";
import type { DateKey } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { radius, size, space, useTheme } from "@/theme";
import { say } from "./announce";
import { chosenLook } from "./choice";
import { Icon } from "./icon";
import { Tap } from "./pressable";
import { useDayKeys } from "./roving";
import { T } from "./text";

const firstOf = (date: DateKey): DateKey => `${date.slice(0, 7)}-01`;
const nextMonth = (first: DateKey): DateKey => firstOf(addDays(first, 32));
const lastMonth = (first: DateKey): DateKey => firstOf(addDays(first, -1));
const nameOf = (first: DateKey) => formatDate(first, { month: "long", year: "numeric" });

/** A month to tap a day in. The same on every phone and in a browser. */
export function DayPicker({
  value,
  onChange,
  min,
  max,
  label,
}: {
  value: DateKey | null;
  onChange: (date: DateKey) => void;
  /** The first day that can be picked. */
  min: DateKey;
  max?: DateKey;
  label: string;
}) {
  const { color } = useTheme();
  const [month, setMonth] = useState(firstOf(value ?? min));
  const count = dayNumber(nextMonth(month)) - dayNumber(month);
  const days = Array.from({ length: count }, (_, i) => addDays(month, i));
  const blanks = weekdayOf(month);
  const can = (d: DateKey) => d >= min && (!max || d <= max);
  const group = useDayKeys({
    first: month,
    value,
    can,
    pick: onChange,
    turnTo: (day) => setMonth(firstOf(day)),
  });
  const turn = (to: DateKey) => {
    setMonth(to);
    say(nameOf(to));
  };
  const move = (to: DateKey, name: string, icon: "chevron-left" | "chevron-right", ok: boolean) => (
    <Tap onPress={() => turn(to)} disabled={!ok} accessibilityLabel={name} style={styles.move}>
      <Icon name={icon} />
    </Tap>
  );
  return (
    <View
      role="group"
      accessibilityLabel={label}
      style={[styles.wrap, { backgroundColor: color.card, borderColor: color.line }]}
    >
      <View style={styles.head}>
        {move(lastMonth(month), kitWords.days.earlier, "chevron-left", month > firstOf(min))}
        <T as="strong" center style={styles.month}>
          {nameOf(month)}
        </T>
        {move(
          nextMonth(month),
          kitWords.days.later,
          "chevron-right",
          !max || nextMonth(month) <= max,
        )}
      </View>
      <View style={styles.week} aria-hidden>
        {Array.from({ length: 7 }, (_, i) => (
          <T key={i} as="small" tone="inkQuiet" center style={styles.cell}>
            {formatDate(addDays("2027-01-03", i), { weekday: "short" }).slice(0, 2)}
          </T>
        ))}
      </View>
      <View
        ref={group}
        accessibilityRole="radiogroup"
        accessibilityLabel={nameOf(month)}
        style={styles.week}
      >
        {Array.from({ length: blanks }, (_, i) => (
          <View key={`blank${i}`} style={styles.cell} />
        ))}
        {days.map((day) => {
          const on = day === value;
          return (
            <Tap
              key={day}
              onPress={() => onChange(day)}
              disabled={!can(day)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on, disabled: !can(day) }}
              aria-checked={on}
              accessibilityLabel={formatDate(day)}
              style={[styles.cell, styles.day]}
            >
              {on && <View style={[styles.chosen, chosenLook(color, on)]} />}
              <T as={on ? "strong" : "body"} center>
                {Number(day.slice(8))}
              </T>
            </Tap>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.card, borderWidth: 1, padding: space.s, gap: space.xs },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  month: { flex: 1 },
  move: { alignItems: "center", justifyContent: "center", borderRadius: radius.pill },
  week: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: `${100 / 7}%`, minWidth: 0 },
  day: {
    minHeight: size.target,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.field,
  },
  chosen: { position: "absolute", inset: 1, borderRadius: radius.field },
});
