import type { DateKey } from "@clearing/core";
import { useState } from "react";
import { Chips, DayPicker } from "@/components";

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
  const [own, setOwn] = useState(!choices.some((c) => c.value === value));
  return (
    <>
      <Chips
        single
        label={label}
        options={[...choices, { value: OWN, label: ownLabel }]}
        value={[own ? OWN : value]}
        onChange={([picked]) => {
          if (!picked) return;
          setOwn(picked === OWN);
          if (picked !== OWN) onChange(picked);
        }}
      />
      {own ? <DayPicker label={label} min={min} value={value} onChange={onChange} /> : null}
    </>
  );
}
