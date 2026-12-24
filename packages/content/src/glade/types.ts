import type { ThingName } from "@clearing/core/glade";

/** One thing they bring, and what they say to each answer. "No" is met as warmly as "yes", or warmer. */
export interface Present {
  /** With the thing in it: "a teapot". */
  offer: (aThing: string) => string;
  accepted: string;
  declined: string;
}

/** Everything one visitor says. Written in their own voice, always in the first person. */
export interface VisitorWords {
  /** "The robin". Inside a sentence, use `the(name)`. */
  name: string;
  /** One line about them, for their page. */
  character: string;
  /** The name of their story. */
  title: string;
  /** Told one part a night, in order. The number of parts must match VISITORS in core/glade. */
  story: string[];
  /** Said when they come for company while their story is still going. True at any point in it. */
  company: string[];
  /** Said once the story is over. These come first, then the company lines come around again. */
  after: string[];
  /**
   * What they say when they bring something: another speech for the second and the third time, and
   * then the first again. They never know what became of the last one, or what the answer was.
   */
  presents: readonly Present[];
  /** Asking for something of theirs: "the teapot". */
  asks: (theThing: string) => string;
  /** Said there and then when they're given something. The note comes later. */
  given: string;
  /** They asked and the person kept it. */
  kept: string;
  /**
   * The thank-you note for each thing they might be given, written once they've had it a while. Goes
   * in the person's notebook.
   */
  thanks: Record<ThingName, string>;
}
