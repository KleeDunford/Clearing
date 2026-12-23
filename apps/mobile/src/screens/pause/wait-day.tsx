import { pauseWords } from "@clearing/content/pause";
import { addDays, waitDates } from "@clearing/core";
import type { DateKey, WaitDay as Day } from "@clearing/core";
import { useState } from "react";
import { View } from "react-native";
import { Chips, DayPicker, Group, useReveal } from "@/components";

const words = pauseWords.choice;
type When = Day | "own";

/** Which day to be asked again: one of the days that fit this place, or any other after today. */
export function WaitDay({
  days,
  value,
  onChange,
  today,
}: {
  days: readonly Day[];
  value: DateKey | null;
  onChange: (date: DateKey | null) => void;
  today: DateKey;
}) {
  const dates = waitDates(today);
  const near = days.find((day) => dates[day] === value);
  const [picking, setPicking] = useState(value !== null && !near);
  const shown: When[] = picking ? ["own"] : near ? [near] : [];
  const month = useReveal(picking);
  const pick = ([when]: When[]) => {
    if (!when) return;
    setPicking(when === "own");
    if (when !== "own") onChange(dates[when]);
  };
  const options: { value: When; label: string }[] = [
    ...days.map((day) => ({ value: day, label: words.days[day] })),
    { value: "own", label: words.ownDate },
  ];
  return (
    <Group label={words.waitLabel}>
      <Chips single label={words.waitLabel} options={options} value={shown} onChange={pick} />
      {picking ? (
        <View ref={month}>
          <DayPicker
            label={words.dateLabel}
            value={value}
            min={addDays(today, 1)}
            onChange={onChange}
          />
        </View>
      ) : null}
    </Group>
  );
}
