import { pauseWords, toOptions, verdictLabels } from "@clearing/content/pause";
import { answersOf, suggestVerdict, verdictOf } from "@clearing/core";
import { ChoiceList, Group, Groups } from "@/components";
import type { StepProps } from "../flow";
import { Lines } from "../lines";

const words = pauseWords.verdict;

/** Everything they answered, also what points the other way, and their say over it. */
export function VerdictStep({ draft, set }: StepProps) {
  const answers = answersOf(draft);
  const said = suggestVerdict(answers).reasons.map((r) => words.reasons[r]);
  const unsure = Object.values(answers).includes("unsure");
  return (
    <Groups>
      <Group label={words.reasonsLabel}>
        <Lines lines={unsure ? [...said, words.unsure] : said} />
      </Group>
      <Group label={words.changeLabel}>
        <ChoiceList
          label={words.changeLabel}
          options={toOptions(verdictLabels)}
          value={verdictOf(draft)}
          onChange={(verdict) => set({ verdict })}
        />
      </Group>
    </Groups>
  );
}
