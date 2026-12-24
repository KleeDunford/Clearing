import { sortNext, sortOpen, sortSkip } from "@clearing/core";
import { isStillHard, sortWords } from "@clearing/content/sort";
import { LinkRow, RatingPair } from "@/components";
import { HelpNotice } from "./help-notice";
import type { StepProps } from "./session";

const words = sortWords.after;

/** How it was. The piles have their place by now, so nothing here keeps them waiting. */
export function AfterStep({ draft, edit, move }: StepProps) {
  return (
    <>
      <RatingPair
        low={words.low}
        high={words.high}
        first={{
          label: words.peakLabel,
          value: draft.peak,
          onChange: (peak) => edit({ peak }),
        }}
        second={{ label: words.endLabel, value: draft.end, onChange: (end) => edit({ end }) }}
      />
      {isStillHard(draft.end) ? <HelpNotice>{words.stillHard}</HelpNotice> : null}
      <LinkRow
        boxed
        spot="notebook"
        title={words.write.title}
        detail={words.write.detail}
        onPress={() => move((d, at) => sortOpen(d, "notes", at))}
      />
    </>
  );
}

export const afterButtons = ({ move }: StepProps) => ({
  next: { onPress: () => move(sortNext) },
  skip: () => move(sortSkip),
});
