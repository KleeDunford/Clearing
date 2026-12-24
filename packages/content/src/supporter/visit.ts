/**
 * Before a visit: their own words from the lessons on one page, with a line or two to say (B21),
 * and afterwards one line for next time. The lessons ask some of the same questions in the same
 * words, and save to the same place.
 */
import { OWN_OFFER } from "@clearing/core/share";
import type { VisitPage, VisitPart } from "@clearing/core/share";

export interface Choice {
  value: string;
  label: string;
  /** What to say for it. Shown in the lesson when it is picked, and on the page. */
  say?: string;
  /** For an offer: it is about the house. Then nothing on the page may say "not about the house". */
  house?: true;
}

/** "Which could you offer this week?" What can hurt someone comes first. */
export const OFFERS: Choice[] = [
  {
    value: "stove",
    label: "Clear the stove together",
    say: "Can we move the papers off the stove? You tell me where they go.",
    house: true,
  },
  {
    value: "path",
    label: "Clear the way to the door",
    say: "I’d sleep better if you could get to the door in the dark. Can we clear that part together?",
    house: true,
  },
  {
    value: "alarms",
    label: "Check the smoke alarms together",
    say: "Can I check your smoke alarm while I’m here?",
    house: true,
  },
  {
    value: "fun",
    label: "Do something that isn’t about the house",
    say: "Want to get out for a bit? The house can wait.",
  },
  {
    value: "carry",
    label: "Drop off what they’ve decided to give away",
    say: "If there’s anything you’ve decided to give away, I can drop it off on my way home.",
    house: true,
  },
  {
    value: "company",
    label: "Keep them company while they sort",
    say: "If you ever want company while you sort, I’ll bring the coffee. You’d do the deciding.",
    house: true,
  },
  { value: OWN_OFFER, label: "Something else" },
];

/** "Is there one you'd like to put down this week?" and what to say in its place. */
export const PUT_DOWN: Choice[] = [
  {
    value: "argue",
    label: "Arguing over objects",
    say: "You know it better than I do. Where would you like it to live?",
  },
  {
    value: "secret",
    label: "Taking things out without asking",
    say: "Is it OK if I take this one out, or would you like it to stay?",
  },
  {
    value: "ultimatum",
    label: "Deadlines and threats",
    say: "I can’t stay over while the hall is blocked. I’d love to take you to lunch.",
  },
  {
    value: "everyTime",
    label: "Bringing it up on every visit",
    say: "I’m not here about the house today. I came to see you.",
  },
  { value: "none", label: "None of these" },
];
/** In its place when the offer is about the house: the two would cancel each other out. */
const ONE_THING = "One thing about the house, and then we’re done with it.";

const picked = (choices: Choice[], value: string) => choices.find((c) => c.value === value);

/** What is on the page for one visit: each thing they picked, and the words that go with it. */
export function visitLines({ offer, offerOwn, putDown }: VisitPage) {
  const chosen = picked(OFFERS, offer);
  const down = picked(PUT_DOWN, putDown);
  const own = offer === OWN_OFFER;
  const everyTime = putDown === "everyTime";
  return {
    /** What they'll offer, by name or in their own words. */
    offer: own ? offerOwn : (chosen?.label ?? ""),
    sayOffer: own ? undefined : chosen?.say,
    /** What they're leaving at home. "None of these" is nothing. */
    putDown: down?.say ? down.label : "",
    // Nobody knows whether an offer of their own is about the house, so then nothing is said.
    sayPutDown: everyTime && own ? undefined : everyTime && chosen?.house ? ONE_THING : down?.say,
  };
}

export const visitWords = {
  title: "Before a visit",
  lede: "One page, to read in the car.",
  /** The two notes on it. */
  notes: { once: "This visit", always: "Every visit" },
  /** Over each thing they wrote or picked. */
  mine: {
    last: "From last time",
    together: "What I’d like to do",
    offer: "What I’ll offer",
    leave: "Not this time",
    glad: "What I’m glad to do",
    cant: "What I can’t do",
    putDown: "What I’m leaving at home",
  },
  say: {
    title: "A line or two to say",
    /** First and last. The one for their offer goes between. */
    hello: "It’s good to see you. How’s your week been?",
    no: "OK. The offer’s still there if you ever want it.",
    voices: "Let’s leave it for today. I’m going for a walk.",
    whenYouWalkIn: "When you walk in",
    offer: "To make the offer",
    ifNo: "If the answer is no",
    ifVoices: "If voices go up",
    /** "Instead of arguing over objects" */
    putDown: (what: string) => `Instead of ${what.charAt(0).toLowerCase()}${what.slice(1)}`,
  },
  change: "Change my page",
  /** When there is nothing on it about the next one. */
  make: "Plan the next visit",
  /** The questions. Everything can be left empty. */
  ask: {
    title: "Your page for the visit",
    lede: "Skip anything you like.",
    when: "When are you going?",
    /** The days close by come as pills. Any other is on a calendar. */
    days: { today: "Today", tomorrow: "Tomorrow", other: "Another day" },
    part: "What time of day?",
    together: {
      label: "Something I’d like to do with them",
      placeholder: "Cards, a walk, the crossword",
    },
    offer: "One small thing I could offer",
    offerOwn: { label: "In your own words", placeholder: "Fix the porch light" },
    leave: { label: "Not this time", placeholder: "Talk about the garage" },
    glad: "What I’m glad to do",
    cant: { label: "What I can’t do", placeholder: "Lend money, store boxes" },
    putDown: "What I’m leaving at home",
    done: "Put it on one page",
    /** In a browser, which may forget it between two visits. */
    browser:
      "If you don’t open Clearing for a week or so, this browser may clear your page. A backup file, in Settings, keeps it.",
  },
  part: {
    morning: "Morning",
    midday: "Around noon",
    afternoon: "Afternoon",
    evening: "Evening",
  } satisfies Record<VisitPart, string>,
  /** "Sunday, January 10, in the morning" */
  on: (day: string, part: VisitPart | "") =>
    part ? `${day}, ${part === "midday" ? "around noon" : `in the ${part}`}` : day,

  after: {
    title: "How did it go?",
    detail: "One line for next time.",
    field: "For next time",
    placeholder: "Leave the garage alone. Lunch was good.",
    save: "Keep it for next time",
    needs: "Write a few words, or skip this.",
    skip: "Nothing to add",
    /** Back to the questions, with the plan as it is and no day on it. */
    notYet: "It didn’t happen. Pick another day",
    /** Said once it is kept. */
    saved: "It will be on your next page.",
    /** The lines from the visits before. */
    earlier: "From earlier visits",
  },
};
