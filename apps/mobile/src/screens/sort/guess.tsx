import { sortNext } from "@clearing/core";
import { sortWords } from "@clearing/content/sort";
import { Button, RatingTen } from "@/components";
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

/** The same way on with a guess or without one. */
export function GuessFooter({ draft, move }: StepProps) {
  const guessed = draft.predicted !== null;
  return (
    <Button
      label={guessed ? words.next : words.skip}
      kind={guessed ? "primary" : "secondary"}
      onPress={() => move(sortNext)}
    />
  );
}
