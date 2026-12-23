import { sortNext, sortSkip } from "@clearing/core";
import { sortWords } from "@clearing/content/sort";
import { BoxFields } from "@/screens/maybe/box-fields";
import type { StepProps } from "./session";

const words = sortWords.maybe;

export function MaybeStep({ draft: { maybe }, edit }: StepProps) {
  return maybe && <BoxFields box={maybe} onChange={(box) => edit({ maybe: box })} />;
}

export const maybeButtons = ({ move }: StepProps) => ({
  next: { label: words.next, onPress: () => move(sortNext) },
  skip: { label: words.skip, onPress: () => move(sortSkip) },
});
