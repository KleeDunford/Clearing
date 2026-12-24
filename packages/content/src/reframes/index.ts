/** The reframing library (S5): the cards, and every word around them. */
import type { Belief, Evidence, Side } from "@clearing/core";
import type { Labels } from "../pause";
import { REFRAME_CARDS } from "./cards";

export { REFRAME_CARDS } from "./cards";

/** What makes it hard, the way a person would say it. Used wherever the app asks about it. */
export const beliefLabels: Labels<Belief> = {
  emotional: { label: "It feels like part of me", detail: "Comfort, company, who I am" },
  memory: { label: "It holds a memory", detail: "I’m afraid I’d forget" },
  control: { label: "I want it to be my choice", detail: "Nobody else gets to decide" },
  responsibility: { label: "It would be a waste", detail: "It’s still good, or I might need it" },
  repair: { label: "I could fix it", detail: "It’s broken, and I know what to do" },
  deal: { label: "It’s free, or a deal", detail: "It costs little or nothing" },
  paid: { label: "I paid for it", detail: "Or I could still send it back" },
  notMine: { label: "It isn’t mine", detail: "It belongs to someone else" },
};

const { paid: _paid, notMine: _notMine, ...aboutADay } = beliefLabels;
/** What made deciding hard, about a whole day. The other two are about one thing in their hands. */
export const dayBeliefs = aboutADay;

const AT_HOME: readonly Belief[] = ["emotional", "memory", "control", "responsibility", "repair"];
const TEMPTED: readonly Belief[] = [
  "deal",
  "repair",
  "responsibility",
  "memory",
  "emotional",
  "control",
];
/** With one thing in their hands. The last two are about a thing, and not about a day of sorting. */
const STUCK: readonly Belief[] = [...AT_HOME, "paid", "notMine"];
/**
 * The reasons to offer, likeliest first: about something that tempts them, about a day or a whole
 * sort at home, or about the one thing they are stuck on. A thing they have at home may have been a
 * deal once, and that is no reason now.
 */
export const beliefOptions = (moment: "pause" | "home" | "stuck") =>
  ({ pause: TEMPTED, home: AT_HOME, stuck: STUCK })[moment].map((value) => ({
    value,
    ...beliefLabels[value],
  }));

/** Cards that were called something else, when they were kept by their name. */
const OLD_TITLES: Record<string, string> = {
  "Free things send a bill later": "free-sends-a-bill",
  "This pull has a top": "this-pull-has-a-top",
};
const LINES = new Map([
  ...REFRAME_CARDS.map((card) => [card.title, card.keep] as const),
  ...Object.entries(OLD_TITLES).map(
    ([title, id]) => [title, REFRAME_CARDS.find((card) => card.id === id)!.keep] as const,
  ),
]);
/**
 * A thought from the notebook, the way it is shown. A card used to be kept by its title, and a title
 * is often a question: the line of that card stands there now. Their own words stay as they are.
 */
export const lineToKeep = (text: string): string => LINES.get(text.trim()) ?? text;

export const reframeWords = {
  title: "I’m stuck on one thing",
  lede: "You can keep it, and you don’t have to decide today.",
  filterLabel: "What makes it hard?",
  /** For someone who can't say, or would rather not. */
  notSure: { label: "I’m not sure" },
  showAll: "Show all the thoughts",
  another: "Show me another",
  /** Under every thought: on to what happens to the thing. */
  decided: "I’ve decided",
  helpedTitle: "These have helped you before",
  allTitle: "All the thoughts",
  /** Over the ones that fit whatever makes it hard. */
  anyTitle: "For anything",
  helps: "This one helps",
  /** Under the thought that says they can. */
  keep: "I’m keeping it",
  /** Whatever they chose under a thought, and after the last one. */
  goes: {
    title: "What happens to the thing?",
    choices: {
      keep: { label: "Keep it" },
      letGo: { label: "Let it go, on a day I pick" },
      maybe: { label: "Put it in a Maybe box" },
      notNow: { label: "Not now" },
    },
    /** For a thing that isn't theirs. */
    notMine: {
      help: "Ask first about anything that isn’t yours.",
      choices: {
        keep: { label: "It stays for now" },
        letGo: { label: "Give it back, on a day I pick" },
        notNow: { label: "Not now" },
      },
    },
    missing: "Pick one first.",
    /** For one that leaves. */
    itemLabel: "What is it?",
    itemPlaceholder: "Such as the blue dress",
  },
  kept: {
    title: "It stays",
    place: "Give it a place where you’ll see it, or use it.",
    /** For a thing that isn't theirs. */
    forNow: { title: "It stays for now", place: "They can say what happens to it, and when." },
    done: "Done",
  },
  leaves: {
    /** "It leaves on Friday, January 8". */
    title: (day: string) => `It leaves ${day}`,
    where: "You’ll find it under What’s waiting.",
    done: "Done",
  },
  /** For a thing that holds a memory: a quiet way to write, under every thought. */
  write: "Write one sentence about it",
  sentence: {
    title: "One sentence about it",
    help: "Who was there, or what comes back when you hold it. It’s yours, whether the thing stays or goes.",
    save: "Put this in my notebook",
    missing: "Write a few words first.",
  },
  written: {
    title: "It’s in your notebook",
    body: "You can add a photo there any time.",
    done: "Done",
  },
  /** After "This one helps": the line of the card, to keep. */
  helped: {
    title: "Keep this line?",
    ownLabel: "Say it your way, if you like",
    ownHelp: "It comes back when you’re stuck again.",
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
  toMaybe: "Start a Maybe box",
};

/**
 * What they would like to be able to do at home, shown where they decide. True for a home that is
 * full and for one that was emptied. It can be changed or taken away wherever it is shown.
 */
export const hopeWords = {
  label: "What you’d like to do at home",
  /** For what they want one room for, over their own words: "Cook at the stove". */
  room: (name: string) => `${name}, the way you’d like it`,
  change: "Change this",
  title: "What would you like to be able to do at home?",
  fieldLabel: "In your own words",
  save: "Save",
  missing: "Write a few words first, or remove it.",
  takeAway: "Remove it",
  gone: "You won’t see it here again.",
  putBack: "Put it back",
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
      return `Of the last ${e.sessions} times you rated your sorting, ${e.easier} were easier than you guessed.`;
    case "boxNotNeeded":
      return `You closed a Maybe box${e.label ? `: ${e.label}` : ""}. After ${about(e.days)}, you hadn’t needed anything from it.`;
    case "pullShrank":
      return `The last time you gave a pull some time, it went from ${e.from} to ${e.to}.`;
    case "leftBehind":
      return `You left something ${about(e.days)} ago: ${e.item}. Has it been on your mind since?`;
  }
}

/** Two lined pages, the same as in the lesson "For things that hold a memory". */
export const twoSidesWords = {
  title: "Keep it or let it go?",
  /** Where the two pages are offered. */
  detail: "Write down both sides",
  help: "You don’t have to decide at the end.",
  sides: {
    keep: { label: "If I keep it", placeholder: "Such as I’d wear it on Sundays" },
    letGo: { label: "If I let it go", placeholder: "Such as I’d get the shelf back" },
  } satisfies Record<Side, { label: string; placeholder: string }>,
  save: "Put this in my notebook",
  missing: "Write a few words first.",
  /** How it stands in the notebook, on the page with the memories. */
  kept: (keep: string, letGo: string) =>
    [keep && `If I keep it: ${keep}`, letGo && `If I let it go: ${letGo}`]
      .filter(Boolean)
      .join("\n"),
  saved: "It’s in your notebook.",
  done: "Done",
};
