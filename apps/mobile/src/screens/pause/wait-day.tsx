import { pauseWords } from "@clearing/content/pause";
import { addDays, mayBeGone, waitingAt } from "@clearing/core";
import type { Place, WaitDay as Day, WaitTime } from "@clearing/core";
import { useState } from "react";
import { View } from "react-native";
import { Chips, DayPicker, Group, useReveal } from "@/components";
import { useData, useNow, useToday } from "@/data";

const words = pauseWords.choice;
type When = Day | "own";

/** When to be asked again: one of the days that fit this place, or any other after today. */
export function WaitDay({
  place,
  value,
  onChange,
}: {
  /** Null when nobody has said where it is. */
  place: Place | null;
  value: WaitTime | null;
  onChange: (time: WaitTime) => void;
}) {
  const [data, now, today] = [useData(), useNow(), useToday()];
  const { days } = waitingAt(data, place, now);
  const near = days.find(
    (d) => d.waitUntil === value?.waitUntil && !d.waitFrom === !value.waitFrom,
  )?.day;
  const [picking, setPicking] = useState(value !== null && !near);
  const shown: When[] = picking ? ["own"] : near ? [near] : [];
  const month = useReveal(picking);
  const pick = ([when]: When[]) => {
    if (!when) return;
    setPicking(when === "own");
    const day = days.find((d) => d.day === when);
    if (day) onChange({ waitUntil: day.waitUntil, waitFrom: day.waitFrom });
  };
  const options: { value: When; label: string }[] = [
    ...days.map(({ day }) => ({ value: day, label: words.days[day] })),
    { value: "own", label: words.ownDate },
  ];
  return (
    <Group label={words.waitLabel} help={mayBeGone(place) ? words.mayBeGone : undefined}>
      <Chips single label={words.waitLabel} options={options} value={shown} onChange={pick} />
      {picking ? (
        <View ref={month}>
          <DayPicker
            label={words.dateLabel}
            value={value?.waitUntil ?? null}
            min={addDays(today, 1)}
            onChange={(waitUntil) => onChange({ waitUntil, waitFrom: null })}
          />
        </View>
      ) : null}
    </Group>
  );
}
