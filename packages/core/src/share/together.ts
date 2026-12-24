/**
 * Whether they live with the person they are here for. With a yes the helping part speaks of our
 * home and this week, and otherwise of their home and the next visit.
 */
import { patchMain, profileOf, settingsOf } from "../data";
import { journalDateFor } from "../time";
import type { Change, Data, Ms, Profile } from "../types";

export type LiveTogether = NonNullable<Profile["liveTogether"]>;

/** Only when they said so. Skipped, or not asked yet, the words are the ones for a visit. */
export const livesTogether = (data: Data): boolean => profileOf(data).liveTogether === "yes";

/** It is asked once. Skipping it is an answer too, and Settings has it from then on. */
export const asksLiveTogether = (data: Data): boolean => {
  const { audience, liveTogether } = profileOf(data);
  return audience === "supporter" && liveTogether === undefined;
};

/**
 * Under one roof somebody can read over their shoulder (G9). Today offers to hide names, on one day
 * and no other. Settings has it from then on.
 */
export function offersHiding(data: Data, now: Ms): boolean {
  const { discreet, hidingOffered } = settingsOf(data);
  return (
    livesTogether(data) && !discreet && (!hidingOffered || hidingOffered === journalDateFor(now))
  );
}
/** It was there to see. */
export const hidingWasOffered = (data: Data, now: Ms): Change[] =>
  settingsOf(data).hidingOffered
    ? []
    : [patchMain(data, "settings", { hidingOffered: journalDateFor(now) }, now)];
export const hideNames = (data: Data, discreet: boolean, now: Ms): Change[] => [
  patchMain(data, "settings", { discreet }, now),
];
