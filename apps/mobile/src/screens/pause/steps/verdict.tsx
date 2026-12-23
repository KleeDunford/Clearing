import { pauseWords, toOptions, verdictLabels } from "@clearing/content/pause";
import { answersOf, suggestVerdict, verdictOf } from "@clearing/core";
import { ChoiceList, T } from "@/components";
import { Ask } from "../ask";
import type { StepProps } from "../flow";
import { Lines } from "../lines";

const words = pauseWords.verdict;

/** What their own answers add up to, and their say over it. */
export function VerdictStep({ draft, set }: StepProps) {
  const { reasons } = suggestVerdict(answersOf(draft));
  return (
    <>
      {reasons.length ? (
        <Ask label={words.reasonsLabel}>
          <Lines lines={reasons.map((r) => words.reasons[r])} />
        </Ask>
      ) : (
        <T>{words.noReasons}</T>
      )}
      <Ask label={words.changeLabel}>
        <ChoiceList
          label={words.changeLabel}
          options={toOptions(verdictLabels)}
          value={verdictOf(draft)}
          onChange={(verdict) => set({ verdict })}
        />
      </Ask>
    </>
  );
}
