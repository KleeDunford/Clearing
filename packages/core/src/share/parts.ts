/**
 * Clearing has a part for the person themselves and one for someone who helps another person. Many
 * people need both. Changing only changes what is shown: nothing in either part is lost.
 */
import { patchMain, profileOf } from "../data";
import { journalDateFor } from "../time";
import type { Audience, Change, Data, Ms } from "../types";
import type { LiveTogether } from "./together";
import { hasVisitWords, visitKey } from "./visit";

/** Everything on their page stays. For a yes, the week on it starts today. */
export function sayLiveTogether(
  data: Data,
  liveTogether: LiveTogether | undefined,
  now: Ms,
): Change[] {
  const { answers } = profileOf(data);
  const since = liveTogether === "yes" ? { [visitKey("since")]: journalDateFor(now) } : null;
  return [patchMain(data, "profile", { liveTogether, answers: { ...answers, ...since } }, now)];
}

export const changePart = (data: Data, audience: Audience, now: Ms): Change[] => [
  patchMain(data, "profile", { audience }, now),
];

/**
 * Whether they have been in the other part too. Then the way across is on Today. Before that it is
 * in Settings, and for the helping part in All tools.
 */
export function hasOtherPart(data: Data): boolean {
  const profile = profileOf(data);
  if (profile.audience === "supporter") return profile.roadmap.length > 0;
  return (
    profile.liveTogether !== undefined ||
    hasVisitWords(profile) ||
    Object.keys(data.course).some((id) => id.startsWith("supporter-"))
  );
}
