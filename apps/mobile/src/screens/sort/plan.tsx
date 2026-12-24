import { canContinueSort, journalDateFor, sortNext, sortSkip } from "@clearing/core";
import { sortWords } from "@clearing/content/sort";
import { Field, Groups } from "@/components";
import { now } from "@/services/clock";
import { OtherWays } from "./other-way";
import type { StepProps } from "./session";
import { WayOutFields } from "./way-out";

const words = sortWords.plan;

export function PlanStep({
  draft: { plan, what = "", others = [], adding = null },
  edit,
}: StepProps) {
  if (!plan) return null;
  return (
    <Groups>
      {/* Today and the day itself call it by these words, and without them by where it came from. */}
      <Field
        label={words.whatLabel}
        placeholder={words.whatPlaceholder}
        value={what}
        onChangeText={(text) => edit({ what: text })}
        returnKeyType="done"
        maxLength={60}
      />
      <WayOutFields plan={plan} onChange={(next) => edit({ plan: next })} />
      {/* Once the pile has a way, some of it can have another. */}
      {plan.way || others.length ? (
        <OtherWays plan={plan} others={others} adding={adding} onChange={edit} />
      ) : null}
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
