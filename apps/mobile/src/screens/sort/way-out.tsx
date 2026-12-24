import { planDates } from "@clearing/core";
import type { SortDraft } from "@clearing/core";
import { toOptions } from "@clearing/content/pause";
import { sortWords, wayLabels } from "@clearing/content/sort";
import { Chips, Group } from "@/components";
import { useToday } from "@/data";
import { DateChoice } from "@/screens/maybe/date-choice";

const words = sortWords.plan;

type Plan = NonNullable<SortDraft["plan"]>;

/**
 * When something leaves the home, and how: a let-go pile, or a Maybe box they let go. The day is
 * filled in, so it comes first, where nobody saves it without having seen it.
 */
export function WayOutFields({ plan, onChange }: { plan: Plan; onChange: (plan: Plan) => void }) {
  const today = useToday();
  const dates = planDates(today);
  return (
    <>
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
          onChange={(when) => onChange({ ...plan, when })}
        />
      </Group>
      <Group label={words.wayLabel}>
        <Chips
          single
          label={words.wayLabel}
          options={toOptions(wayLabels)}
          value={plan.way ? [plan.way] : []}
          onChange={([way = null]) => onChange({ ...plan, way })}
        />
      </Group>
    </>
  );
}
