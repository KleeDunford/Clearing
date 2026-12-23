import { canContinueSort, journalDateFor, planDates, sortNext, sortSkip } from "@clearing/core";
import { toOptions } from "@clearing/content/pause";
import { sortWords, wayLabels } from "@clearing/content/sort";
import { Chips, Group, Groups } from "@/components";
import { useToday } from "@/data";
import { DateChoice } from "@/screens/maybe/date-choice";
import { now } from "@/services/clock";
import type { StepProps } from "./session";

const words = sortWords.plan;

export function PlanStep({ draft: { plan }, edit }: StepProps) {
  const today = useToday();
  if (!plan) return null;
  const dates = planDates(today);
  return (
    <Groups>
      <Group label={words.wayLabel}>
        <Chips
          single
          label={words.wayLabel}
          options={toOptions(wayLabels)}
          value={plan.way ? [plan.way] : []}
          onChange={([way = null]) => edit({ plan: { ...plan, way } })}
        />
      </Group>
      <Group label={words.whenLabel}>
        <DateChoice
          label={words.whenLabel}
          choices={[
            { value: dates.today, label: words.today },
            { value: dates.tomorrow, label: words.tomorrow },
            { value: dates.week, label: words.week },
          ]}
          ownLabel={words.ownDate}
          min={today}
          value={plan.when}
          onChange={(when) => edit({ plan: { ...plan, when } })}
        />
      </Group>
    </Groups>
  );
}

export const planButtons = ({ draft, move }: StepProps) => ({
  next: {
    label: words.next,
    // The days on the page are all real ones, so this is about how it leaves.
    needs: !canContinueSort(draft, journalDateFor(now())) && words.missing,
    onPress: () => move(sortNext),
  },
  skip: { label: words.skip, onPress: () => move(sortSkip) },
});
