import { feelingLabels, pauseStepWords, toOptions } from "@clearing/content/pause";
import { beliefOptions } from "@clearing/content/reframes";
import { useState } from "react";
import { Chips, Group, Groups, More, RatingTen } from "@/components";
import type { StepProps } from "../flow";

export function UrgeStep({ draft, set }: StepProps) {
  const words = pauseStepWords(draft.length).urge;
  // Folded away until it is wanted, but never when there is an answer in it.
  const [showFeelings] = useState(draft.feeling !== null);
  const feelings = (
    <Chips
      single
      label={words.feelingLabel}
      options={toOptions(feelingLabels)}
      value={draft.feeling ? [draft.feeling] : []}
      onChange={([feeling = null]) => set({ feeling })}
    />
  );
  return (
    <Groups>
      <RatingTen
        label={words.ratingLabel}
        low={words.low}
        high={words.high}
        value={draft.urgeBefore}
        onChange={(urgeBefore) => set({ urgeBefore })}
      />
      <Group label={words.beliefsLabel}>
        <Chips
          label={words.beliefsLabel}
          options={beliefOptions("pause")}
          value={draft.beliefs}
          onChange={(beliefs) => set({ beliefs })}
        />
      </Group>
      {showFeelings ? (
        <Group label={words.feelingLabel}>{feelings}</Group>
      ) : (
        <More label={words.feelingLabel}>{feelings}</More>
      )}
    </Groups>
  );
}

/** The same question again. The two glasses are side by side on the next page, where they decide. */
export function UrgeAgainStep({ draft, set }: StepProps) {
  const { urge, urgeAgain: words } = pauseStepWords(draft.length);
  return (
    <RatingTen
      label={words.ratingLabel}
      low={urge.low}
      high={urge.high}
      value={draft.urgeAfter}
      onChange={(urgeAfter) => set({ urgeAfter })}
    />
  );
}
