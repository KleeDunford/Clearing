import { sortNext, sortToEnd } from "@clearing/core";
import { isStillHard, sortWords } from "@clearing/content/sort";
import { RatingPair } from "@/components";
import { HelpNotice } from "./help-notice";
import type { StepProps } from "./session";

const words = sortWords.after;

export function AfterStep({ draft, edit }: StepProps) {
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
    </>
  );
}

export const afterButtons = ({ move }: StepProps) => ({
  next: { onPress: () => move(sortNext) },
  skip: { label: words.toEnd, onPress: () => move(sortToEnd) },
});
