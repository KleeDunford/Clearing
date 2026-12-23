import { onramp } from "@clearing/content/onramp";
import { Button } from "@/components";

/**
 * The one button under a question. Until something is answered it offers to skip, so there is never
 * a dead button to wonder about.
 */
export function GoOn({
  ready,
  onNext,
  onSkip,
  label = onramp.nav.continue,
  skipLabel = onramp.nav.skip,
}: {
  ready: boolean;
  onNext: () => void;
  onSkip: () => void;
  label?: string;
  skipLabel?: string;
}) {
  return ready ? (
    <Button label={label} onPress={() => onNext()} />
  ) : (
    <Button label={skipLabel} kind="quiet" onPress={() => onSkip()} />
  );
}
