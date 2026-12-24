/**
 * The numbers behind the glade, in one place. They were tuned with simulation.test.ts and nobody
 * has tested them with people yet; docs/design/glade-rules.md says which are guesses and why.
 */
import type { AreaId } from "../types";

/** The way one visitor behaves. */
interface VisitorRule {
  /** They come once any one of these parts is open. Empty: they come anyway. */
  needs: readonly AreaId[];
  /** Chapters in their story. Must match packages/content/src/glade. */
  chapters: number;
  /** Visit nights they stay away after coming. */
  rest: number;
}

/** New faces come in this order, each as soon as what they need is open (see `newFaceDue`). */
export const VISITORS = {
  robin: { needs: [], chapters: 8, rest: 1 },
  hedgehog: { needs: [], chapters: 8, rest: 1 },
  rabbit: { needs: [], chapters: 8, rest: 1 },
  heron: { needs: ["pond", "stream"], chapters: 8, rest: 1 },
  fox: { needs: [], chapters: 8, rest: 1 },
  owl: { needs: ["orchard"], chapters: 8, rest: 1 },
  traveler: { needs: [], chapters: 6, rest: 7 },
  deer: { needs: ["hilltop"], chapters: 8, rest: 1 },
  otter: { needs: ["pond", "stream"], chapters: 8, rest: 1 },
} as const satisfies Record<string, VisitorRule>;
export type VisitorName = keyof typeof VISITORS;
export const VISITOR_NAMES = Object.keys(VISITORS) as VisitorName[];
/** Too rare to be called with a meal: they come when the road brings them. */
export const NOT_FOR_DINNER: readonly VisitorName[] = ["traveler"];

export const THINGS = [
  "basket",
  "lantern",
  "stool",
  "stoneDish",
  "windChime",
  "teapot",
  "umbrella",
  "kite",
] as const;
export type ThingName = (typeof THINGS)[number];

/** In the order they open when nobody chooses: each of the first three brings someone new. */
export const PARTS = ["pond", "orchard", "hilltop", "stream"] as const;
export type PartName = (typeof PARTS)[number];

export const FLOWERS = ["bluebells", "primroses", "poppies", "heather"] as const;
export type FlowerName = (typeof FLOWERS)[number];

/* ------------------------------------------------------------------- seeds */

/** One for each day looked back on, and one for each day with a Pause or a Sort in it. */
export const SEEDS = { welcome: 2, journalDay: 1, practiceDay: 1 } as const;
/**
 * The most that are ever kept. Hosting, not hoarding (I5): past this, seeds go straight into the
 * ground and flowers come up by themselves, so nothing piles up and nothing is taken away.
 */
export const TIN = 20;
/** Flowers come up by themselves one patch at a time, this many days apart. */
export const SELF_SOWN_REST_DAYS = 3;

/** After this many evenings in all, the woods give something by themselves (see `gift`). */
export const GIFTS = { at: [14, 30, 45, 60], every: 15 } as const;

export const PRICES = { birds: 3, meal: 3, flowers: 5, part: 10 } as const;
/** Flowers bloom this long, then they are over. */
export const BLOOM_DAYS = 14;
/** The small birds come by for this long. */
export const BIRD_DAYS = 7;

/* ---------------------------------------------------------------- the night */

/** Each open spot adds this to the chance of a second visitor, and again of a third. */
export const COMPANY_PER_OPEN_SPOT = 0.15;
/** Two look-backs in one evening bring two nights' visitors. Never more than this together. */
export const MOST_HERE = 4;
/** The chance of an offer on a night that can have one. */
export const OFFER_CHANCE = 0.3;
/** Days between two offers, whoever makes them. */
export const OFFER_REST_DAYS = 5;
/** Days before a thing that was offered, asked for or passed on comes up again. */
export const THING_REST_DAYS = 30;
/** Days until a thank-you note comes: they write it once they've had the thing a while. */
export const NOTE_DAYS = 7;
