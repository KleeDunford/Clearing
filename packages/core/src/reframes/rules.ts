/**
 * Which of their own rules speaks to this moment. Nobody is asked to file a rule, so this reads
 * it: "Nothing comes home the day I first see it" is about bringing things in, "The let-go pile
 * leaves on Fridays" is not. The lists are guesses. A rule they fit badly is shown later, or not.
 */
import type { Data, Ms, OwnWords, Place, Route, RuleOffer } from "../types";
import { ownRules } from "./notebook";

const COMING_IN =
  /\b(buy|buying|bought|purchase|sales?|deals?|bargains?|stores?|shop|shops|shopping|online|order|cart|price|pay|spend|free|curb|curbside|thrift|gifts?|new|tempt\w*|want|spot|live|(come|comes|coming|came|bring|brings|bringing|take|takes|taking)( \w+)? (in|home|back))\b/i;
const GOING_OUT =
  /\b(let|lets|letting|go|goes|going|leave|leaves|pile|piles|box|boxes|donat\w*|give|giving|trash|recycl\w*|sort|sorting|keep|keeping|haven[’']t used)\b/i;
/** Neither: a rule about how the home is kept. */
const AT_HOME =
  /\b(mail|table|counter|floor|stove|sink|dishes|path|hall|stairs|bed|drawer|laundry|newspapers?|magazines?)\b/i;

/**
 * Words for one kind of place, and for one way of coming in. A rule about free things is no help
 * with a price in hand, and one about yard sales is none at the curb.
 */
const PLACES: Partial<Record<Place, RegExp>> = {
  shop: /\b(stores?|shops?|shopping|mall|aisle|checkout|cart)\b/i,
  online: /\b(online|website|cart|ordering|orders?|apps?|phone)\b/i,
  post: /\b(marketplace|craigslist|freecycle|buy nothing|posts?|posted|listings?|online|apps?|phone)\b/i,
  thrift: /\b(thrift|goodwill|secondhand|second-hand|flea|(yard|garage|estate|rummage) sales?)\b/i,
  curbside: /\b(curb|curbside|sidewalk|street|trash day|dumpsters?|roadside)\b/i,
  freeTable: /\b(giveaways?|swaps?|free (table|box|pile)s?)\b/i,
  person: /\b(gifts?|offers?|offered|hand-me-downs?)\b/i,
};
const ROUTES: Record<Route, RegExp> = {
  bought: /\b(buy|buying|bought|price|pay|spend|spending|sales?|deals?|bargains?)\b/i,
  free: /\bfree\b/i,
  gift: /\b(gifts?|free)\b/i,
  found: /\b(free|found|find)\b/i,
};
/** A free thing "gets the same questions as a bought one": what a rule is about comes first in it. */
const aboutFree = (text: string) => /^\W*(\w+\W+){0,2}free\b/i.test(text);

/** Where the thing is, and how it would come in. */
export interface RuleWhere {
  place: Place;
  route: Route;
}

const namesAPlace = (text: string) => Object.values(PLACES).some((words) => words.test(text));

const AT_NIGHT = /\b(nights?|tonight|midnight|late|evenings?|bed|bedtime|morning)\b/i;
/** They have a rule about buying online, or about the night. */
export const speaksOf = (text: string, about: RuleOffer): boolean =>
  about === "night" ? AT_NIGHT.test(text) : !!PLACES.online?.test(text);

/** How well a rule fits, highest first. 0 is not at all. */
function fit(text: string, moment: "pause" | "sort", where: RuleWhere | null): number {
  const comingIn = COMING_IN.test(text) || namesAPlace(text);
  const goingOut = GOING_OUT.test(text);
  if (moment === "sort") return goingOut ? 2 : comingIn ? 0 : 1;
  if (!comingIn) return goingOut || AT_HOME.test(text) ? 0 : 2;
  const narrow = namesAPlace(text) || aboutFree(text);
  // One for every place comes before one for a place they may not be in.
  if (!where) return narrow ? 3 : 4;
  if (aboutFree(text) && where.route === "bought") return 1;
  if (PLACES[where.place]?.test(text) || ROUTES[where.route].test(text)) return 5;
  return narrow ? 1 : 4;
}

/**
 * The rule to show: the one that fits the moment and the place best, and of those the newest. One
 * made after `since` comes before them, if it fits at all: they were told they would see it. Null
 * when none does.
 */
export function ruleFor(
  data: Data,
  moment: "pause" | "sort",
  where: RuleWhere | null = null,
  since: Ms = Infinity,
): OwnWords | null {
  const isNew = (rule: OwnWords) => Number(rule.createdAt > since);
  const [best] = ownRules(data)
    .map((rule) => ({ rule, n: fit(rule.text, moment, where) }))
    .filter((r) => r.n > 0)
    .sort((a, b) => isNew(b.rule) - isNew(a.rule) || b.n - a.n);
  return best?.rule ?? null;
}
