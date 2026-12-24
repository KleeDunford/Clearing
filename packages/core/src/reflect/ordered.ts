/**
 * What they bought in an online store. That evening it is ordered. It comes in on the day they say
 * that it came (`Reflection.arrived`), and only then, so nothing comes in twice.
 */
import type { CameIn, Data, PauseRecord, Reflection } from "../types";

export const isOnlineBuy = ({ place, placeSkipped, practiceTrip }: PauseRecord): boolean =>
  place === "online" && !placeSkipped && !practiceTrip;

/** Whether a line on the list of what came in is something they ordered that day. */
export function isOrdered(data: Data, { pauseId }: Pick<CameIn, "pauseId">): boolean {
  const pause = data.pauses[pauseId ?? ""];
  return !!pause && isOnlineBuy(pause);
}

/** Whether anything came into the house that day. */
export const somethingCameIn = (
  data: Data,
  { cameIn, arrived }: Pick<Reflection, "cameIn" | "arrived">,
): boolean => !!arrived?.length || cameIn.some((thing) => !isOrdered(data, thing));
