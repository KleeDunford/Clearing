/**
 * Which of their own rules speaks to this moment. Nobody is asked to file a rule, so this reads
 * it: "Nothing comes home the day I first see it" is about bringing things in, "The let-go pile
 * leaves on Fridays" is not. The lists are guesses. A rule they fit badly is shown later, or not.
 */
import type { Data, OwnWords } from "../types";
import { ownRules } from "./notebook";

const COMING_IN =
  /\b(buy|buying|bought|purchase|sales?|deals?|bargains?|stores?|shop|shops|shopping|online|order|cart|price|pay|spend|free|curb|curbside|thrift|gifts?|new|tempt\w*|want|spot|live|(come|comes|coming|came|bring|brings|bringing|take|takes|taking)( \w+)? (in|home|back))\b/i;
const GOING_OUT =
  /\b(let|lets|letting|go|goes|going|leave|leaves|pile|piles|box|boxes|donat\w*|give|giving|trash|recycl\w*|sort|sorting|keep|keeping|haven[’']t used)\b/i;
/** Neither: a rule about how the home is kept. */
const AT_HOME =
  /\b(mail|table|counter|floor|stove|sink|dishes|path|hall|stairs|bed|drawer|laundry|newspapers?|magazines?)\b/i;

/** How well a rule fits: 2 it speaks of this, 1 it may, 0 it speaks of something else. */
function fit(text: string, moment: "pause" | "sort"): 0 | 1 | 2 {
  const [here, there] = moment === "pause" ? [COMING_IN, GOING_OUT] : [GOING_OUT, COMING_IN];
  if (here.test(text)) return 2;
  return there.test(text) || (moment === "pause" && AT_HOME.test(text)) ? 0 : 1;
}

/** The rule to show: the one that fits best, the newest of those. Null when none does. */
export function ruleFor(data: Data, moment: "pause" | "sort"): OwnWords | null {
  const rules = ownRules(data).map((rule) => ({ rule, n: fit(rule.text, moment) }));
  return (rules.find((r) => r.n === 2) ?? rules.find((r) => r.n === 1))?.rule ?? null;
}
