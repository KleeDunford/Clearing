import { addDays, dayBeforeLetter, letterDay, maybeRevisitDate } from "@clearing/core";
import type { DateKey } from "@clearing/core";
import { maybeWords } from "@clearing/content/maybe";
import { useState } from "react";
import { Chips, DayPicker } from "@/components";
import { useData, useToday } from "@/data";

const OWN = "own";

/** A few likely days to tap, or a month to pick any other day from. Always holds a real day. */
export function DateChoice({
  label,
  choices,
  ownLabel,
  min,
  value,
  onChange,
}: {
  label: string;
  choices: readonly { value: DateKey; label: string }[];
  ownLabel: string;
  /** The first day that can be picked. */
  min: DateKey;
  value: DateKey;
  onChange: (date: DateKey) => void;
}) {
  const [asked, setAsked] = useState(false);
  // A day that is on none of them can have come from somewhere else on the page.
  const own = asked || !choices.some((c) => c.value === value);
  return (
    <>
      <Chips
        single
        label={label}
        options={[...choices, { value: OWN, label: ownLabel }]}
        value={[own ? OWN : value]}
        onChange={([picked]) => {
          if (!picked) return;
          setAsked(picked === OWN);
          if (picked !== OWN) onChange(picked);
        }}
      />
      {own ? <DayPicker label={label} min={min} value={value} onChange={onChange} /> : null}
    </>
  );
}

const words = maybeWords.form;

/** The day a box comes up. When a letter about their home names a day soon, the day before is first. */
export function BoxDay({
  label,
  value,
  onChange,
}: {
  label: string;
  value: DateKey;
  onChange: (date: DateKey) => void;
}) {
  const data = useData();
  const today = useToday();
  const letter = letterDay(data);
  const before = dayBeforeLetter(data, today);
  return (
    <DateChoice
      label={label}
      choices={[
        ...(letter && before ? [{ value: before, label: words.beforeLetter(letter) }] : []),
        { value: maybeRevisitDate(today), label: words.month },
      ]}
      ownLabel={words.ownDate}
      min={addDays(today, 1)}
      value={value}
      onChange={onChange}
    />
  );
}
