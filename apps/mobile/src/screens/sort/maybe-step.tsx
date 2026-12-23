import { canContinueSort, sortNext, sortSkip } from "@clearing/core";
import { sortWords } from "@clearing/content/sort";
import { Button } from "@/components";
import { useToday } from "@/data";
import { BoxFields } from "@/screens/maybe/box-fields";
import type { StepProps } from "./session";

const words = sortWords.maybe;

export function MaybeStep({ draft: { maybe }, edit }: StepProps) {
  return maybe && <BoxFields box={maybe} onChange={(box) => edit({ maybe: box })} />;
}

export function MaybeFooter({ draft, move }: StepProps) {
  const today = useToday();
  return (
    <>
      <Button
        label={words.next}
        disabled={!canContinueSort(draft, today)}
        onPress={() => move(sortNext)}
      />
      <Button kind="quiet" label={words.skip} onPress={() => move(sortSkip)} />
    </>
  );
}
