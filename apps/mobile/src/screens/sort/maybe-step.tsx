import { sortNext, sortSkip } from "@clearing/core";
import { maybeWords } from "@clearing/content/maybe";
import { sortWords } from "@clearing/content/sort";
import { T } from "@/components";
import { BoxFields } from "@/screens/maybe/box-fields";
import type { StepProps } from "./session";

const words = sortWords.maybe;

/** What to write on the real box is here, because no page comes after this one to say it. */
export function MaybeStep({ draft: { maybe }, edit }: StepProps) {
  return (
    maybe && (
      <>
        <BoxFields box={maybe} onChange={(box) => edit({ maybe: box })} />
        <T tone="inkSoft">{maybeWords.form.tip}</T>
      </>
    )
  );
}

export const maybeButtons = ({ move }: StepProps) => ({
  next: { label: words.next, onPress: () => move(sortNext) },
  skip: { label: words.skip, onPress: () => move(sortSkip) },
});
