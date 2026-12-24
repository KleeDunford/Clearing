import { sortNext } from "@clearing/core";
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

/** One button, whether they guessed or not. */
export const guessButtons = ({ move }: StepProps) => ({
  next: { label: words.next, onPress: () => move(sortNext) },
});
