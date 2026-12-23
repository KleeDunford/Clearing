import { canContinueSort, sortNext } from "@clearing/core";
import { sortWords } from "@clearing/content/sort";
import { useState } from "react";
import { Button, RatingTen, T } from "@/components";
import { useToday } from "@/data";
import type { StepProps } from "./session";

const words = sortWords.guess;

export function GuessStep({ draft, edit }: StepProps) {
  return (
    <RatingTen
      label={words.ratingLabel}
      low={words.low}
      high={words.high}
      value={draft.predicted}
      onChange={(predicted) => edit({ predicted })}
    />
  );
}

export function GuessFooter({ draft, move }: StepProps) {
  const today = useToday();
  const [asked, setAsked] = useState(false);
  const ready = canContinueSort(draft, today);
  return (
    <>
      {asked && !ready ? (
        <T accessibilityLiveRegion="polite" center>
          {words.missing}
        </T>
      ) : null}
      <Button label={words.next} onPress={() => (ready ? move(sortNext) : setAsked(true))} />
    </>
  );
}
