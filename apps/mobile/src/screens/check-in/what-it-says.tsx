import { checkInWords } from "@clearing/content/check-in";
import { checkInsOf, checkInWorry } from "@clearing/core";
import type { Data, DateKey } from "@clearing/core";
import { Button, Sections, T } from "@/components";
import { Spot } from "@/components/art";
import { Settle } from "@/components/motion";
import { useDrawing } from "@/theme";
import { Also, Changes } from "./changes";
import type { Changed } from "./changes";
import { HelpOffer } from "./help-offer";

/** The end of a check: what changed since the one before, or that this is where they start from. */
export function WhatItSays({
  data,
  today,
  changed,
  since,
  onPast,
}: {
  data: Data;
  today: DateKey;
  changed: Changed | null;
  /** The day of the check before, as it is said. */
  since: string;
  onPast: () => void;
}) {
  const { saved } = checkInWords;
  const { spot } = useDrawing();
  const all = checkInsOf(data).length;
  return (
    <Sections>
      <HelpOffer data={data} />
      {changed ? (
        <>
          <Changes {...changed} since={since} />
          <Also data={data} today={today} />
        </>
      ) : (
        <>
          <T>{all === 1 ? saved.first : saved.later}</T>
          {checkInWorry(data).length ? null : (
            <Settle>
              <Spot name="cup" size={spot} />
            </Settle>
          )}
        </>
      )}
      {all > 1 ? (
        <Button kind="quiet" icon="calendar" label={saved.seeAll} onPress={onPast} />
      ) : null}
    </Sections>
  );
}
