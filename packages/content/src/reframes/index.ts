/** The reframing library (S5): the cards, and every word around them. */
import type { Belief, Evidence, Side, ThinkingStyle } from "@clearing/core";
import type { Labels } from "../pause";

export { REFRAME_CARDS } from "./cards";

/** The four beliefs, the way a person would say them. Used wherever the app asks about them. */
export const beliefLabels: Labels<Belief> = {
  emotional: { label: "It feels like part of me", detail: "Comfort, company, who I am" },
  memory: { label: "It holds a memory", detail: "I'm afraid I'd forget" },
  control: { label: "I want it to be my choice", detail: "Nobody else gets to decide" },
  responsibility: { label: "It would be a waste", detail: "It's still good, or I might need it" },
};
export const styleLabels: Labels<ThinkingStyle> = {
  allOrNothing: { label: "All or nothing" },
  justInCase: { label: "What if I need it one day" },
  overestimatingNeed: { label: "I'm sure I'll use it" },
  perfectlyGood: { label: "It's still perfectly good" },
};

export const reframeWords = {
  title: "Stuck on one thing",
  lede: "Other ways to look at a thing you can't decide about. None of them tells you what to choose.",
  filterLabel: "What makes it hard?",
  showAll: "Show them all",
  another: "Show me another",
  helpedTitle: "These have helped you before",
  allTitle: "All of them",
  helps: "This one helps",
  /** After "This one helps". Three ways to go on, and none of them is better. */
  helped: {
    title: "Take that with you",
    body: "Keep the thing, let it go, or give it more time. You choose.",
    ownLabel: "Say it your way",
    ownHelp: "Put it in your notebook, and it will come up first next time.",
    done: "Done",
  },
  /** Copies the card, or their version of it, into the person's own words. */
  save: "Put this in my notebook",
  saved: "It's in your notebook.",
  ownTitle: "In your own words",
  ownAdd: "Write your own",
  evidenceTitle: "From your own notes",
  whyTitle: "What you're making room for",
  why: (why: string) => `You wrote: “${why}”`,
  /** After the last thought. */
  noneFit: {
    title: "None of these fits today",
    body: "That's fine. You don't have to know yet.",
    maybe: "At home, a Maybe box can hold the thing until you do.",
  },
  toMaybe: "Start a Maybe box",
};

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
      return `Of the last ${e.sessions} sorting sessions you rated, ${e.easier} were easier than you guessed.`;
    case "boxNotNeeded":
      return `You closed a Maybe box${e.label ? `: ${e.label}` : ""}. After ${about(e.days)}, you hadn't needed anything from it.`;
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
      placeholder: "For example, I use it on Sundays",
      starters: ["I use it", "It reminds me of someone", "I'd have to buy another"],
    },
    letGo: {
      label: "Reasons to let it go",
      placeholder: "For example, I'd have the chair back",
      starters: ["I'd get the space back", "Someone else could use it", "I'd forgotten I had it"],
    },
  } satisfies Record<Side, { label: string; placeholder: string; starters: string[] }>,
  reasonLabel: "A reason",
  add: "Add",
  remove: (reason: string) => `Take out: ${reason}`,
  empty: "Nothing here yet",
  /** Always shown: this list is for the moment, and nothing keeps it. */
  notKept: "This list isn't saved. It's gone when you close the app.",
  startOver: "Clear the list",
  close:
    "There's no score. One strong reason can outweigh five small ones. Read both sides back. Which feels true?",
};
