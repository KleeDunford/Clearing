/**
 * Before a visit: their own words from the lessons on one page, with a line or two to say (B21).
 * The lessons ask the same questions in the same words, and save to the same place.
 */

export interface Choice {
  value: string;
  label: string;
  /** What to say for it. Shown in the lesson when it is picked, and on the page. */
  say?: string;
}

/** "Which could you offer this week?" */
export const OFFERS: Choice[] = [
  {
    value: "company",
    label: "Keep them company while they sort",
    say: "If you ever want company while you sort, I’ll bring the coffee. You’d do the deciding.",
  },
  {
    value: "carry",
    label: "Drop off what they’ve decided to give away",
    say: "If there’s anything you’ve decided to give away, I can drop it off on my way home.",
  },
  {
    value: "alarms",
    label: "Check the smoke alarms together",
    say: "Can I check your smoke alarm while I’m here?",
  },
  {
    value: "fun",
    label: "Do something that isn’t about the house",
    say: "Want to get out for a bit? The house can wait.",
  },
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
    say: "I’m not here about the house today. How’s your week been?",
  },
  { value: "none", label: "None of these" },
];

export const visitWords = {
  title: "Before a visit",
  lede: "One page, to read in the car.",
  /** Over each thing they wrote or picked, on their page. */
  mine: {
    together: "What I’d like to do",
    offer: "What I’ll offer",
    glad: "What I’m glad to do",
    cant: "What I can’t do",
    putDown: "What I’m leaving at home",
  },
  say: {
    title: "A line or two to say",
    /** First and last. The one for their offer goes between. */
    hello: "It’s good to see you. How’s your week been?",
    no: "OK. The offer’s still there if you ever want it.",
    whenYouWalkIn: "When you walk in",
    offer: "To make the offer",
    ifNo: "If the answer is no",
    /** "Instead of arguing over objects" */
    putDown: (what: string) => `Instead of ${what.charAt(0).toLowerCase()}${what.slice(1)}`,
  },
  change: "Change my page",
  /** The questions. Everything can be left empty. */
  ask: {
    title: "Your page for the visit",
    lede: "Skip anything. It stays on this device, and they can’t see it.",
    together: {
      label: "Something I’d like to do with them",
      placeholder: "For example: cards, a walk, the crossword",
    },
    offer: "One small thing I could offer",
    noOffer: "Nothing this time",
    glad: "What I’m glad to do",
    cant: { label: "What I can’t do", placeholder: "For example: lend money, store boxes" },
    putDown: "What I’m leaving at home",
    done: "Put it on one page",
  },
  saved: "Saved.",
};
