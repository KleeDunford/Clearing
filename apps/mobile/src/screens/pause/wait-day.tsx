import { pauseWords } from "@clearing/content/pause";
import { waitDates } from "@clearing/core";
import type { DateKey } from "@clearing/core";
import { useState } from "react";
import { View } from "react-native";
import { Chips, DayPicker, useReveal } from "@/components";
import { Ask } from "./ask";

const words = pauseWords.choice;
type When = "tomorrow" | "week" | "own";
const OPTIONS: { value: When; label: string }[] = [
  { value: "tomorrow", label: words.tomorrow },
  { value: "week", label: words.week },
  { value: "own", label: words.ownDate },
];

/** Which day to be asked again: tomorrow, in a week, or any day after today. */
export function WaitDay({
  value,
  onChange,
  today,
}: {
  value: DateKey | null;
  onChange: (date: DateKey | null) => void;
  today: DateKey;
}) {
  const { tomorrow, week } = waitDates(today);
  const [picking, setPicking] = useState(value !== null && value !== tomorrow && value !== week);
  const shown: When[] = picking
    ? ["own"]
    : value === tomorrow
      ? ["tomorrow"]
      : value === week
        ? ["week"]
        : [];
  const month = useReveal(picking);
  const pick = ([when]: When[]) => {
    if (!when) return;
    setPicking(when === "own");
    if (when !== "own") onChange(when === "week" ? week : tomorrow);
  };
  return (
    <Ask label={words.waitLabel}>
      <Chips single label={words.waitLabel} options={OPTIONS} value={shown} onChange={pick} />
      {picking ? (
        <View ref={month}>
          <DayPicker label={words.dateLabel} value={value} min={tomorrow} onChange={onChange} />
        </View>
      ) : null}
    </Ask>
  );
}
