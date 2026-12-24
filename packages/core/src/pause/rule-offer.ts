/**
 * After the second time online, or the second time at night, the last page offers the one rule that
 * fits: once, and never where they have a rule of their own about it. The words are in content.
 */
import { list, patchMain, profileOf } from "../data";
import { ownRules } from "../reframes/notebook";
import { speaksOf } from "../reframes/rules";
import { dayPartFor } from "../time";
import type { Change, Data, Ms, PauseRecord, RuleOffer } from "../types";

/** Once may be chance. A guess. */
const OFFER_FROM = 2;

const FITS: Record<RuleOffer, (p: PauseRecord) => boolean> = {
  online: (p) => !p.placeSkipped && p.place === "online",
  night: (p) => dayPartFor(p.createdAt) === "night",
};

/**
 * The rule to offer after this Pause, which is saved already. Null when there is none, and once
 * Today has held one out (`worthKnowing`): a rule is offered once in all.
 */
export function ruleToOffer(data: Data, pauseId: string): RuleOffer | null {
  const now = data.pauses[pauseId];
  const { ruleOffered, patternToday } = profileOf(data);
  if (!now || now.practiceTrip || ruleOffered || patternToday) return null;
  const pauses = list(data, "pauses").filter((p) => !p.practiceTrip);
  const offers = Object.keys(FITS) as RuleOffer[];
  return (
    offers.find(
      (offer) =>
        FITS[offer](now) &&
        pauses.filter(FITS[offer]).length >= OFFER_FROM &&
        !ownRules(data).some((rule) => speaksOf(rule.text, offer)),
    ) ?? null
  );
}

/** It was on the page. Nothing is offered again, whatever they did with it. */
export const markRuleOffered = (data: Data, offer: RuleOffer, now: Ms): Change[] =>
  profileOf(data).ruleOffered ? [] : [patchMain(data, "profile", { ruleOffered: offer }, now)];
