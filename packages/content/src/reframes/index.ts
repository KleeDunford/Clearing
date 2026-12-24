/** The reframing library (S5): the cards, and every word around them. */
import type { Belief, Evidence, Side } from "@clearing/core";
import type { Labels } from "../pause";

export { REFRAME_CARDS } from "./cards";
export { DAY_THOUGHTS } from "./day";

/** What makes it hard, the way a person would say it. Used wherever the app asks about it. */
export const beliefLabels: Labels<Belief> = {
  emotional: { label: "It feels like part of me", detail: "Comfort, company, who I am" },
  memory: { label: "It holds a memory", detail: "I’m afraid I’d forget" },
  control: { label: "I want it to be my choice", detail: "Nobody else gets to decide" },
  responsibility: { label: "It would be a waste", detail: "It’s still good, or I might need it" },
  repair: { label: "I could fix it", detail: "It’s broken, and I know what to do" },
  deal: { label: "It’s free, or a deal", detail: "It costs little or nothing" },
};

const AT_HOME: readonly Belief[] = ["emotional", "memory", "control", "responsibility", "repair"];
const TEMPTED: readonly Belief[] = [
  "deal",
  "repair",
  "responsibility",
  "memory",
  "emotional",
  "control",
];
/**
 * The reasons to offer, likeliest first. A thing they have at home may have been a deal once, and
 * that is no reason now.
 */
export const beliefOptions = (moment: "pause" | "home") =>
  (moment === "pause" ? TEMPTED : AT_HOME).map((value) => ({ value, ...beliefLabels[value] }));

export const reframeWords = {
  title: "I’m stuck on one thing",
  lede: "You can keep it, and you don’t have to decide today.",
  filterLabel: "What makes it hard?",
  /** For someone who can't say, or would rather not. */
  notSure: { label: "I’m not sure", detail: "Show me a few thoughts" },
  showAll: "Show all the thoughts",
  another: "Show me another",
  helpedTitle: "These have helped you before",
  allTitle: "All the thoughts",
  /** Over the ones that fit whatever makes it hard. */
  anyTitle: "For anything",
  helps: "This one helps",
  /** Under every thought. The main button only under the one that says they can. */
  keep: "I’m keeping it",
  kept: {
    title: "It stays",
    body: "You looked at it, and you chose. That’s the habit.",
    place: "Now it needs a place where you’ll see it, or use it.",
    done: "Done",
  },
  /** For a thing that holds a memory: a quiet way to write, under every thought. */
  write: "Write one sentence about it",
  sentence: {
    title: "One sentence about it",
    help: "Who was there, or what comes back when you hold it. It’s yours, whether the thing stays or goes.",
    save: "Put it in my notebook",
    missing: "Write a few words first.",
  },
  written: {
    title: "It’s in your notebook",
    body: "You can add a photo there any time.",
    done: "Done",
  },
  /** After "This one helps". */
  helped: {
    title: "Take that with you",
    body: "What happens to the thing is up to you.",
    ownLabel: "Say it your way, if you like",
    ownHelp: "It comes back when you’re stuck again.",
    done: "Done",
  },
  /** Copies the thought, or their version of it, into the notebook. */
  save: "Put this in my notebook",
  saved: "It’s in your notebook.",
  /** Not "in your own words": it can be a card they kept as it was. */
  ownTitle: "From your notebook",
  ruleTitle: "Your rule",
  ownAdd: "Write your own",
  evidenceTitle: "What happened before",
  /** In a Sort, after the last thought. */
  noneFit: "None of these fits today, and that’s fine. A Maybe box can hold it until you know.",
  /** On its own page, after the last thought. */
  end: {
    title: "None of these fits today",
    body: "That’s fine. A Maybe box can hold it until you know.",
  },
  toMaybe: "Start a Maybe box",
};

/**
 * What they would like to be able to do at home, shown where they decide. True for a home that is
 * full and for one that was emptied. It can be changed or taken away wherever it is shown.
 */
export const hopeWords = {
  label: "What you’d like at home",
  /** For what they want one room for, over their own words: "Cook at the stove". */
  room: (name: string) => `${name}, the way you’d like it`,
  change: "Change this",
  title: "What would you like to be able to do at home?",
  fieldLabel: "In your own words",
  save: "Save",
  missing: "Write a few words first, or take it away.",
  takeAway: "Don’t show this again",
  gone: "It won’t come up again.",
  putBack: "Put it back",
};

/** After the look-back: one kind thought about the day, and another for whoever wants it. */
export const dayThoughtWords = { another: "Another one", done: "Done" };

/** "about 3 weeks". */
function about(days: number): string {
  if (days < 14) return `${days} ${days === 1 ? "day" : "days"}`;
  if (days < 60) return `about ${Math.round(days / 7)} weeks`;
  if (days < 365) return `about ${Math.round(days / 30)} months`;
  return "a year or more";
}

const session = (area: string) => (area ? `When you sorted “${area}”` : "One time you sorted");

/** A sentence or two about their own history. True numbers, no cheering. */
export function evidenceLine(e: Evidence): string {
  switch (e.kind) {
    case "easierThanGuessed":
      return `${session(e.area)}, you guessed ${e.predicted} out of 10. The hardest moment was ${e.peak}.`;
    case "cameDown":
      return `${session(e.area)}, the hardest moment was ${e.peak} out of 10. By the end it had come down to ${e.end}.`;
    case "usuallyEasier":
      return `Of the last ${e.sessions} times you rated your sorting, ${e.easier} were easier than you guessed.`;
    case "boxNotNeeded":
      return `You closed a Maybe box${e.label ? `: ${e.label}` : ""}. After ${about(e.days)}, you hadn’t needed anything from it.`;
    case "pullShrank":
      return `The last time you gave a pull some time, it went from ${e.from} to ${e.to}.`;
    case "leftBehind":
      return `You left something ${about(e.days)} ago: ${e.item}. Has it been on your mind since?`;
  }
}

/** The two-sided list. */
export const twoSidesWords = {
  title: "Keep it or let it go?",
  /** Where the list is offered. */
  detail: "Write down both sides",
  help: "Write a few reasons on each side. Be fair to both.",
  sides: {
    keep: {
      label: "Reasons to keep it",
      starters: ["I use it", "It reminds me of someone", "I’d have to buy another"],
    },
    letGo: {
      label: "Reasons to let it go",
      starters: ["I’d get the space back", "Someone else could use it", "I’d forgotten I had it"],
    },
  } satisfies Record<Side, { label: string; starters: string[] }>,
  reasonLabel: "A reason",
  /** Always shown: this list is for the moment, and nothing keeps it. */
  notKept: "This list isn’t saved. It’s gone when you close the app.",
  startOver: "Clear the list",
  close:
    "There’s no score. One strong reason can outweigh five small ones. Read both sides back. Which feels true?",
};
