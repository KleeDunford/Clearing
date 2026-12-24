/**
 * Whether they live with the person they are here for. With a yes the helping part speaks of our
 * home and this week, and otherwise of their home and the next visit.
 */
import { profileOf } from "../data";
import type { Data, Profile } from "../types";

export type LiveTogether = NonNullable<Profile["liveTogether"]>;

/** Only when they said so. Skipped, or not asked yet, the words are the ones for a visit. */
export const livesTogether = (data: Data): boolean => profileOf(data).liveTogether === "yes";

/** It is asked once. Skipping it is an answer too, and Settings has it from then on. */
export const asksLiveTogether = (data: Data): boolean => {
  const { audience, liveTogether } = profileOf(data);
  return audience === "supporter" && liveTogether === undefined;
};
