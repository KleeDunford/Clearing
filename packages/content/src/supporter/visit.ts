/**
 * Their own page: what they wrote in the lessons and here, with a line or two to say (B21), and
 * afterwards one line for next time. For someone who visits it is about the next visit, and for two
 * people who live together about this week. The lessons ask some of the same questions in the same
 * words, and save to the same place.
 */
import { OWN } from "@clearing/core/share";
import type { VisitPage, VisitPart } from "@clearing/core/share";
import { either, read } from "./either";
import type { Written } from "./either";
import { ASK_AGAIN } from "./home";

export interface Choice {
  value: string;
  label: string;
  /** What to say for it. Shown in the lesson when it is picked, and on the page. */
  say?: string;
  /**
   * For an offer about fire or the way out: what to say to a no. Those are asked again (./home), and
   * for anything else a no is the end of it.
   */
  ifNo?: string;
  /** For an offer: it is about the house. Then nothing on the page may say to leave the house out. */
  house?: true;
  /** For something they won't do: "Instead of arguing over things". */
  instead?: string;
}

/** "Which could you offer this week?" What can hurt someone comes first. */
export const OFFERS: Written<Choice[]> = [
  {
    value: "stove",
    label: "Clear the stove together",
    say: "Can we move the papers off the stove? You tell me where they go.",
    ifNo: ASK_AGAIN.stove,
    house: true,
  },
  {
    value: "path",
    label: "Clear the way to the door",
    say: either(
      "I’d sleep better if you could get to the door in the dark. Can we clear that part together?",
      "I’d sleep better if we could both get to the door in the dark. Can we clear that part together?",
    ),
    ifNo: ASK_AGAIN.exits,
    house: true,
  },
  {
    value: "alarms",
    label: "Check the smoke alarms together",
    say: either(
      "Can I check your smoke alarm while I’m here?",
      "Can we test the smoke alarms? You press, and I’ll listen in the bedroom.",
    ),
    ifNo: ASK_AGAIN.alarms,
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
    say: either(
      "If there’s anything you’ve decided to give away, I can drop it off on my way home.",
      "If there’s anything you’ve decided to give away, I can drop it off this week.",
    ),
    house: true,
  },
  {
    value: "company",
    label: "Keep them company while they sort",
    say: either(
      "If you ever want company while you sort, I’ll bring the coffee. You’d do the deciding.",
      "If you ever want company while you sort, I’ll make the coffee. You’d do the deciding.",
    ),
    house: true,
  },
  { value: OWN, label: "Something else" },
];

/** One thing they won't do, and what to say in its place. */
export const PUT_DOWN: Written<Choice[]> = [
  {
    value: "argue",
    label: "Argue over things",
    instead: "arguing over things",
    say: "You know it better than I do. Where would you like it to live?",
  },
  {
    value: "secret",
    label: "Take things out without asking",
    instead: "taking things out",
    say: "Is it OK if I take this one out, or would you like it to stay?",
  },
  {
    value: "ultimatum",
    label: "Set deadlines, or make threats",
    instead: "a deadline or a threat",
    say: either(
      "I can’t stay over while the hall is blocked. I’d love to take you to lunch.",
      "I can’t sleep in here while the bed is full, so I’ll take the couch tonight. Can we clear my half together tomorrow?",
    ),
  },
  either(
    {
      value: "everyTime",
      label: "Bring it up on every visit",
      instead: "bringing it up",
      say: "I’m not here about the house today. I came to see you.",
    },
    {
      value: "everyTime",
      label: "Bring it up every day",
      instead: "bringing it up",
      say: "Let’s leave the house out of it tonight. What would you like to do?",
    },
  ),
  { value: OWN, label: "Something else" },
  { value: "none", label: "None of these" },
];
/** To a no, unless it is about something dangerous. */
const LEAVE_IT = "OK. The offer’s still there if you ever want it.";
/** In its place when the offer is about the house: the two would cancel each other out. */
const ONE_THING = "One thing about the house, and then we’re done with it.";

export const choicesFor = (choices: Written<Choice[]>, together: boolean) =>
  read(choices, together) as Choice[];
const picked = (choices: Written<Choice[]>, together: boolean, value: string) =>
  choicesFor(choices, together).find((c) => c.value === value);

/** What is on the page this time: each thing they picked, and the words that go with it. */
export function visitLines({ offer, offerOwn, putDown, putDownOwn }: VisitPage, together: boolean) {
  const chosen = picked(OFFERS, together, offer);
  const down = picked(PUT_DOWN, together, putDown);
  const own = offer === OWN;
  const everyTime = putDown === "everyTime";
  return {
    /** What they'll offer, by name or in their own words. */
    offer: own ? offerOwn : (chosen?.label ?? ""),
    sayOffer: own ? undefined : chosen?.say,
    /** And what to say to a no. */
    sayNo: chosen?.ifNo ?? LEAVE_IT,
    /** What they won't do. "None of these" is nothing. */
    putDown: putDown === OWN ? putDownOwn : down?.say ? down.label : "",
    insteadOf: down?.instead ?? "",
    // Nobody knows whether an offer of their own is about the house, so then nothing is said.
    sayPutDown: everyTime && own ? undefined : everyTime && chosen?.house ? ONE_THING : down?.say,
  };
}

const parts = {
  morning: "Morning",
  midday: "Around noon",
  afternoon: "Afternoon",
  evening: "Evening",
} satisfies Record<VisitPart, string>;
const inThe = (part: VisitPart | "") =>
  part ? `, ${part === "midday" ? "around noon" : `in the ${part}`}` : "";

export const visitWords = {
  title: either("Your next visit", "This week"),
  lede: either("To read before you go in.", undefined),
  /** Its name once the day has been, while it can still be read. */
  been: "What you had planned",
  /** The two notes on it. The first has the day in place of its name, when there is one. */
  notes: {
    once: either("This visit", "This week"),
    always: either("Every visit", "Every week"),
  },
  /** Over each thing they wrote or picked. */
  mine: {
    last: "From last time",
    together: either("What I’d like to do", "One thing to do together"),
    offer: "What I’ll offer",
    putDown: "What I won’t do",
    forMe: "Something for me",
    glad: "What I’m glad to do",
    cant: "What I can’t do",
    agreed: "What we agreed",
  },
  say: {
    title: "A line or two to say",
    /** First and last. The one for their offer goes between. */
    hello: either("It’s good to see you. How’s your week been?", "Hi. How was your day?"),
    voices: "Let’s leave it for today. I’m going for a walk.",
    whenYouWalkIn: either("When you walk in", "When you come home"),
    offer: "To make the offer",
    ifNo: "If the answer is no",
    ifVoices: "If voices go up",
    putDown: (what: string) => `Instead of ${what}`,
  },
  change: "Change my page",
  /** Its time is over, or they say so. It begins with everything on the one before. */
  anew: "Start a new page",
  /** When there is nothing on it about the next one. */
  make: either("Plan the next visit", "Plan this week"),
  /** The questions. Everything can be left empty. */
  ask: {
    lede: "Skip anything you like.",
    /** On a new page that begins with the one before. */
    again: "This is what you had. Change anything you like.",
    when: "When are you going?",
    /** The days close by come as pills. Any other is on a calendar. */
    days: { today: "Today", tomorrow: "Tomorrow", other: "Another day" },
    part: "What time of day?",
    together: {
      label: either("Something I’d like to do with them", "One thing to do together"),
      placeholder: either(
        "Such as cards, a walk, the crossword",
        "Such as breakfast out, a movie, a walk",
      ),
    },
    offer: "One small thing I could offer",
    offerOwn: {
      label: "What I could offer, in my own words",
      placeholder: "Such as fix the porch light",
    },
    putDown: "One thing I won’t do",
    putDownOwn: {
      label: "What I won’t do, in my own words",
      placeholder: either("Such as talk about the garage", "Such as talk about the hall at dinner"),
    },
    forMe: {
      label: "Something for me",
      placeholder: either(
        "Such as a quiet evening afterwards, a call to a friend",
        "Such as a swim on Thursday, a call to a friend",
      ),
    },
    glad: "What I’m glad to do",
    cant: {
      label: "What I can’t do",
      placeholder: either(
        "Such as lend money, store boxes",
        "Such as pay for more shelves, give up my desk",
      ),
    },
    /** Only for a home they share. The lesson asks it in the same words. */
    agreed: {
      label: "What we agreed",
      placeholder: "Such as the window end of the table stays clear",
    },
    done: "Save",
    /** In a browser, which may forget it between two visits. */
    browser:
      "If you don’t open Clearing for a week or so, this browser may clear your page. “Keep a copy”, in Settings, saves it.",
  },
  part: parts,
  /** "Sunday, January 10, in the morning" */
  on: (day: string, part: VisitPart | "") => `${day}${inThe(part)}`,
  /** "Today, in the morning" */
  onToday: (part: VisitPart | "") => `Today${inThe(part)}`,
  /** Over the page for a week: "From Sunday, January 10". */
  from: (day: string) => `From ${day}`,

  after: {
    title: "How did it go?",
    detail: "One line for next time.",
    field: "For next time",
    placeholder: either(
      "Such as: leave the garage alone. Lunch was good.",
      "Such as: breakfast out was good. Not before coffee.",
    ),
    save: "Save",
    needs: "Write a few words, or skip this.",
    skip: "Nothing to add",
    /** The same plan, with another day on it. A week can't not happen. */
    notYet: either("It didn’t happen. Pick another day", undefined),
    /** Said once it is kept. */
    saved: "It’s on your page.",
    /** The lines from the ones before. */
    earlier: either("From earlier visits", "From earlier weeks"),
  },

  /** In its place when details are hidden: someone may be looking on. */
  cover: {
    title: "Your page",
    body: "Your own notes are on it.",
    show: "Show my page",
  },
};
