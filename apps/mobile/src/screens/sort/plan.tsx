import { canContinueSort, journalDateFor, sortNext, sortSkip } from "@clearing/core";
import { sortWords } from "@clearing/content/sort";
import { Field, Groups } from "@/components";
import { now } from "@/services/clock";
import type { StepProps } from "./session";
import { WayOutFields } from "./way-out";

const words = sortWords.plan;

export function PlanStep({ draft: { plan, what = "" }, edit }: StepProps) {
  if (!plan) return null;
  return (
    <Groups>
      <WayOutFields plan={plan} onChange={(next) => edit({ plan: next })} />
      {/* The day says these words, and without them that some things from the spot left. */}
      <Field
        label={words.whatLabel}
        placeholder={words.whatPlaceholder}
        value={what}
        onChangeText={(text) => edit({ what: text })}
        returnKeyType="done"
        maxLength={60}
      />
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
