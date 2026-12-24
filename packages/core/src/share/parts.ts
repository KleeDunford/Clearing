/**
 * Clearing has a part for the person themselves and one for someone who helps another person. Many
 * people need both. Changing only changes what is shown: nothing in either part is lost.
 */
import { patchMain, profileOf } from "../data";
import { letterComesBack, letterStepNow, openLetter } from "../safety";
import { promisesDue } from "../today/promised";
import { journalDateFor } from "../time";
import type { Audience, Change, Data, Ms } from "../types";
import { livesTogether } from "./together";
import type { LiveTogether } from "./together";
import { hasSaidHow, hasVisitWords, visitKey, visitPage, visitStage } from "./visit";

/**
 * Everything on their page stays. For a yes, the week on it starts today, unless it is about a visit
 * that has been: that one is over, and doesn't turn into this week.
 */
export function sayLiveTogether(
  data: Data,
  liveTogether: LiveTogether | undefined,
  now: Ms,
): Change[] {
  const { answers } = profileOf(data);
  const today = journalDateFor(now);
  const over = visitStage(data, now) === "over";
  const since = (over && visitPage(data).when) || today;
  const week = {
    [visitKey("since")]: since,
    ...(over && hasSaidHow(data) ? { [visitKey("said")]: since } : null),
  };
  const patch = { liveTogether, answers: { ...answers, ...(liveTogether === "yes" && week) } };
  return [patchMain(data, "profile", patch, now)];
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

/**
 * Whether something of their own waits for them today: a thing that leaves, one they waited with, a
 * Maybe box, or a letter about their home. The helping part says that there is something, and never
 * what. Not before they have been through the first questions: until then their Today can't show it.
 */
export function ownIsDue(data: Data, now: Ms): boolean {
  const { roadmap, onrampDoneAt } = profileOf(data);
  if (!roadmap.length || !onrampDoneAt) return false;
  const letter = openLetter(data);
  return (
    promisesDue(data, now).length > 0 ||
    (!!letter &&
      (!!letter.day || !!letterComesBack(data) || !!letterStepNow(data, journalDateFor(now))))
  );
}

/**
 * The other way round: a visit today, or one or a week that they haven't said anything about. A week
 * that is going on asks for nothing.
 */
export function theirPageIsDue(data: Data, now: Ms): boolean {
  const stage = visitStage(data, now);
  return stage === "after" || (stage === "today" && !livesTogether(data));
}
