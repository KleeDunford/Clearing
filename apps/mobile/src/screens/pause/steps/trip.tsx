import { placeLabels, toOptions, tripWords } from "@clearing/content/pause";
import type { Place } from "@clearing/core";
import { Chips, Group, Groups } from "@/components";
import type { StepProps } from "../flow";
import { Lines } from "../lines";

/** Places you can walk out of. */
const PLACES: readonly Place[] = ["shop", "thrift", "curbside", "freeTable", "other"];
const words = tripWords.trip;

export function TripStep({ draft, set }: StepProps) {
  return (
    <Groups>
      <Lines lines={words.steps} />
      <Group label={words.placeLabel}>
        <Chips
          single
          label={words.placeLabel}
          options={toOptions(placeLabels).filter((o) => PLACES.includes(o.value))}
          value={draft.place ? [draft.place] : []}
          onChange={([place = null]) => set({ place })}
        />
      </Group>
    </Groups>
  );
}
