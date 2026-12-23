import { sortNext, sortSkip } from "@clearing/core";
import { sortWords } from "@clearing/content/sort";
import { RatingTen } from "@/components";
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

/** The solid one starts the clock with a guess or without. */
export const guessButtons = ({ move }: StepProps) => ({
  next: { label: words.next, onPress: () => move(sortNext) },
  skip: { label: words.skip, onPress: () => move(sortSkip) },
});
