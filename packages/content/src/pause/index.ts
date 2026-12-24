/** Every word in "Something is tempting me" (S3), the practice trip and the waiting list. */
import { addDays, formatDate, lineFor } from "@clearing/core";
import type {
  DateKey,
  Feeling,
  PauseAnswer,
  PauseHelp,
  PauseLength,
  PauseOutcome,
  PauseQuestionId,
  PauseRecord,
  PauseVerdict,
  Place,
  Route,
  VerdictReason,
  WaitDay,
} from "@clearing/core";
import { evidenceLine, hopeWords, reframeWords } from "../reframes";
import { clockLabel } from "../settings/reminders";
import { flowWords, toOptions } from "./options";
import type { Labels } from "./options";

export { flowWords, toOptions } from "./options";
export type { Labels } from "./options";

/** "today", "tomorrow", or "on Tuesday, January 12". */
export function onDay(date: DateKey, today: DateKey): string {
  if (date === today) return "today";
  if (date === addDays(today, 1)) return "tomorrow";
  return `on ${formatDate(date)}`;
}

/* ------------------------------------------------------------- lists of choices */

/** In an order that also sits well as chips: short ones share a line. */
export const placeLabels: Labels<Place> = {
  shop: { label: "In a store" },
  online: { label: "Online store" },
  home: { label: "At home" },
  post: { label: "Marketplace or free post" },
  thrift: { label: "Thrift store or yard sale" },
  freeTable: { label: "Free table or giveaway" },
  person: { label: "Someone is offering it" },
  curbside: { label: "By the curb" },
  other: { label: "Somewhere else" },
};
export const routeLabels: Labels<Route> = {
  bought: { label: "I’d buy it" },
  free: { label: "It’s free" },
  gift: { label: "It’s a gift" },
  found: { label: "I found it" },
};
export const feelingLabels: Labels<Feeling> = {
  calm: { label: "Calm" },
  hopeful: { label: "Hopeful" },
  proud: { label: "Proud" },
  tired: { label: "Tired" },
  lonely: { label: "Lonely" },
  anxious: { label: "Anxious" },
  sad: { label: "Sad" },
  bored: { label: "Bored" },
  overwhelmed: { label: "Overwhelmed" },
  irritated: { label: "Irritated" },
};
export const answerLabels: Labels<PauseAnswer> = {
  yes: { label: "Yes" },
  no: { label: "No" },
  unsure: { label: "Not sure" },
};
/** The quick one has no name: it is what "Something is tempting me" opens with. */
export const lengthLabels: Labels<Exclude<PauseLength, "quick">> = {
  full: { label: "Think it through", detail: "A few more questions first." },
  trip: { label: "Practice trip", detail: "Go, look, and leave with empty hands." },
};
export const outcomeLabels: Labels<PauseOutcome> = {
  left: { label: "Leave it" },
  waiting: { label: "Wait" },
  took: { label: "Take it" },
};
const tripOutcomeLabels: Labels<"left" | "took"> = {
  left: { label: "I left with empty hands" },
  took: { label: "Something came with me" },
};
/** The last choice, for this kind. Pair with `pauseChoices` in core. */
export const outcomeOptions = (length: PauseLength) =>
  length === "trip" ? toOptions(tripOutcomeLabels) : toOptions(outcomeLabels);

/* --------------------------------------------------------------------- the steps */

export const pauseWords = {
  ...flowWords,
  start: {
    title: "Something is tempting me",
    lede: "Take a minute before you decide. You can still take it.",
    /** Over the two longer ways, and one left half-way. The question itself is `spot`. */
    moreTitle: "If you have more time",
    carryOn: "Go on with the one you started",
  },
  resume: { ...flowWords.resume, title: "You started one before" },

  /** Always on screen, on every step before the choice. */
  toChoice: "I’ve decided",
  /** Under the choice, for someone whose answers are clear and whose hands aren't. */
  toTalk: "I still want it",

  item: {
    title: "What is it?",
    itemLabel: "The thing",
    itemPlaceholder: "Such as a lamp",
    placeLabel: "Where are you?",
    routeLabel: "How would it come in?",
    /** Folded away: what is inside, where it has a price. */
    more: "Add a price or a photo",
    priceLabel: "Price",
    /** Said when they go on and what is in the box is no price. */
    priceNeeds: "Type the price as a number, like 12.50, or leave it blank.",
  },
  spot: {
    title: "Where would it live?",
    help: "Picture the exact spot. Is it empty right now?",
    choiceLabel: "Is there a spot for it?",
    choices: {
      yes: { label: "Yes, and it’s empty" },
      no: { label: "There’s no empty spot yet" },
      unsure: { label: "I’m not sure" },
    } satisfies Labels<PauseAnswer>,
    spotLabel: "Which spot?",
    spotPlaceholder: "Such as the hall hook",
    /** Under "yes". An empty home has a spot for everything, and this is then what matters. */
    lost: "Is it to replace something you lost?",
    /** Said to both answers. */
    lostSaid: {
      yes: "Of course you’d want it back. It’s yours to decide, today or later.",
      no: "Something new, then. It’s yours to decide, today or later.",
    },
  },
  questions: {
    title: "A few quick questions",
    help: "Skip any you like.",
    ask: {
      alreadyHave: "Do you already have something like it?",
      useSoon: "Will you use it in the next month?",
      whereLive: "Is there an empty spot for it?",
      getLater: "Could you get one later if you needed it?",
      helpsGoal: "Does it help with the room you’re working on?",
      replacesLost: "Is it to replace something you lost?",
    } satisfies Record<PauseQuestionId, string>,
    /** The fifth question, when the app knows what the room is for: "cook dinner at the stove". */
    helpsPurpose: (purpose: string) => `You said your room is for this: ${purpose}. Does it help?`,
  },
  verdict: {
    titles: {
      needed: "It sounds like you need this",
      between: "This one could go either way",
      notNeeded: "It sounds like you could do without it",
    } satisfies Record<PauseVerdict, string>,
    reasonsLabel: "What you said",
    reasons: {
      useSoon: "You’d use it in the next month.",
      hasSpot: "There’s an empty spot for it.",
      noneLikeIt: "You don’t have one like it.",
      helpsGoal: "It helps with your room.",
      haveOne: "You already have something like it.",
      notSoon: "You don’t expect to use it in the next month.",
      noSpot: "There’s no empty spot for it yet.",
      canGetLater: "You could get one later.",
      cantGetLater: "You don’t think you could get one later.",
      notGoal: "It doesn’t help with your room.",
      replacesLost: "It would replace something you lost.",
    } satisfies Record<VerdictReason, string>,
    /** After the others, when some answers were "Not sure". */
    unsure: "You weren’t sure about the rest.",
  },
  urge: {
    title: "How strong is the pull?",
    help: "There’s no right number.",
    ratingLabel: "The pull right now",
    low: "no pull",
    high: "as strong as it gets",
    beliefsLabel: "What is it about? Pick any that fit.",
    feelingLabel: "How are you feeling?",
  },
  reframes: {
    title: "Another way to look at it",
    helps: "This one helps",
    another: "Show me another",
    /** After the last one: on to Stuck on one thing, where the rest are. */
    more: "Find more like these",
  },
  ride: {
    title: "Ride it out",
    lines: [
      "A pull is a bit like a wave. It builds, it peaks, and it usually starts to ease, even if you do nothing about it.",
      "Put the thing down, or look away from the screen. Let your shoulders drop.",
      "Breathe out slowly. Notice where in your body you feel the pull, and let it be there.",
      "There’s no clock here. Stay as long as you want.",
    ],
    /** Turns to the next line early. They also turn by themselves, slowly. */
    another: "Another thought",
    ready: "I’m ready",
  },
  urgeAgain: {
    title: "How strong is it now?",
    help: "Lower, the same or higher: all three are useful to know.",
    ratingLabel: "The pull now",
    /** The two numbers, side by side. */
    before: "Before",
    now: "Now",
    /** Said when the pull got smaller. When it didn't, the two numbers are enough. */
    eased: "It got smaller with a little time.",
  },
  choice: {
    title: "You decide",
    label: "What will you do?",
    waitLabel: "When do you want to choose?",
    /** Under that, where a thing may be somebody else's by tomorrow. */
    mayBeGone: "It may be gone by then.",
    days: {
      today: "Later today",
      tomorrow: "Tomorrow",
      week: "In a week",
    } satisfies Record<WaitDay, string>,
    ownDate: "Pick a day",
    dateLabel: "The day",
    noteLabel: "A note to yourself for that day",
    notePlaceholder: "For example, measure the shelf first",
    save: "Save",
    missing: "Pick one first, and then save.",
    missingDate: "Pick a day first, and then save.",
  },
  /** Asked once it is all saved, after the quick way. All of it can stay blank. */
  notes: {
    title: "For your notes, if you like",
    itemLabel: "What was it?",
    placeLabel: "Where were you?",
    /** When it can wait, the thing is still there. */
    waiting: {
      title: "So you know it when it comes up",
      itemLabel: "What is it?",
      placeLabel: "Where is it?",
    },
  },
  /** It is coming home, and they said there is no empty spot. It is only a question. */
  makeRoom: {
    label: "What would have to leave first?",
    help: "There’s no empty spot for it yet.",
    placeholder: "Such as the old lamp",
    plan: "Plan for it to leave",
    said: "It’s on your plan. Clearing will ask about it tomorrow.",
    undo: "Take it off the plan",
  },
};

const spotLine = (answer: PauseAnswer, spot: string) =>
  ({
    yes: spot
      ? `You said there’s an empty spot for it: ${spot}.`
      : "You said there’s an empty spot for it.",
    no: "You said there’s no empty spot for it yet.",
    unsure: "You weren’t sure where it would live.",
  })[answer];

const LOST = "You said it would replace something you lost. Wanting that back makes sense.";

/**
 * What stands over the three choices: something of theirs, under a small label, or one plain line.
 * It says back what they said and adds nothing.
 */
export function pauseHelpWords(help: PauseHelp): { label: string; own: string } | { line: string } {
  switch (help.kind) {
    case "rule":
      return { label: reframeWords.ruleTitle, own: help.text };
    case "purpose":
      return { label: hopeWords.room(help.room), own: help.text };
    case "hope":
      return { label: hopeWords.label, own: help.text };
    case "lost":
      return { line: LOST };
    case "spot":
      return { line: spotLine(help.answer, help.spot) };
    case "before":
      return { line: evidenceLine(help.evidence) };
  }
}

/** What a practice trip says instead, on the steps it shares with a Pause. */
export const tripWords = {
  toChoice: "I’m done here",
  trip: {
    title: "A practice trip",
    help: "Practice at wanting something, and letting it be.",
    steps: [
      "Pick a place that pulls at you a little, not the hardest one.",
      "Leave your cards and big bags at home, if that helps.",
      "Look at whatever you like. Pick things up. Notice the pull.",
      "Leave with what you came with.",
    ],
    placeLabel: "Where will you go?",
    next: "I’m there",
  },
  urge: { ...pauseWords.urge, title: "How strong is the pull here?" },
  ride: {
    ...pauseWords.ride,
    title: "Stay with it, then go",
    lines: [
      "Stand near the thing that pulls the most. You don’t have to argue with it.",
      "Breathe out slowly. Let the pull be there without doing anything about it.",
      "When you’re ready, walk out. Slowly is fine.",
    ],
    ready: "I’m outside",
  },
  urgeAgain: { ...pauseWords.urgeAgain, title: "How strong is it now you’re outside?" },
  choice: {
    ...pauseWords.choice,
    title: "How did it end?",
    label: "How did it end?",
    itemLabel: "What caught your eye?",
  },
};

/** The words for a step, for this kind of Pause. */
export const pauseStepWords = (length: PauseLength) =>
  length === "trip" ? { ...pauseWords, ...tripWords } : pauseWords;

/* ------------------------------------------------------------------- the finish */

/** The same after every choice, because the same thing was done well. A new one each day. */
const HABIT = [
  "You stopped, you looked, and you chose. That’s the habit.",
  "You gave yourself a minute before you chose. That’s the habit.",
  "Something pulled at you, and you stopped to look at it. That’s the habit.",
  "You took a breath, and then you chose. That’s the whole habit.",
] as const;

type Finished = Pick<
  PauseRecord,
  "outcome" | "practiceTrip" | "homeSpot" | "waitUntil" | "waitFrom" | "verdict" | "answers"
>;

/** "18:00" for a moment in time, the way settings keep a time. */
const clockOf = (at: number) => {
  const d = new Date(at);
  return clockLabel(`${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`);
};

/** When a thing that waits is on Today. "from 6:00 PM", "tomorrow", "on Tuesday, January 12". */
const comesBack = (until: DateKey | null, from: number | null | undefined, today: DateKey) =>
  !until ? "" : until === today && from ? ` from ${clockOf(from)}` : ` ${onDay(until, today)}`;

/**
 * The last screen. Leaving it, waiting and taking it are written with the same care. `reminder` is
 * the time of the evening reminder, "20:00", where this device has one and it is on.
 */
export function pauseFinish(
  pause: Finished,
  today: DateKey,
  reminder: string | null = null,
): { title: string; body: string[] } {
  const { outcome, practiceTrip, homeSpot, waitUntil, waitFrom, verdict, answers } = pause;
  const habit = lineFor(HABIT, today);
  if (practiceTrip)
    return outcome === "left"
      ? {
          title: "Empty hands, on purpose",
          body: [
            "You went, you looked, and you left with what you came with.",
            "If it still tugs at you tonight, that’s normal. Notice how it is by tomorrow.",
          ],
        }
      : {
          title: "Something came home",
          body: [
            "You went, you looked, and you noticed how it happened. That’s worth as much as empty hands.",
            "Give it a place, and enjoy it.",
          ],
        };
  if (outcome === "left")
    return {
      title: "You left it",
      body: [habit, "If it tugs at you later on, that’s normal. It’s often quieter by tomorrow."],
    };
  if (outcome === "waiting")
    return {
      title: "It can wait",
      body: [
        habit,
        `It will be on Today when you open Clearing${comesBack(waitUntil, waitFrom, today)}. ${
          reminder
            ? `Your evening reminder comes at ${clockLabel(reminder)}.`
            : "There’s no alert for it."
        }`,
      ],
    };
  // By their own answer it has nowhere to go. No praise for that: the page asks what could leave.
  if (answers.whereLive === "no") return { title: "It’s coming home", body: [] };
  return {
    title: verdict === "needed" ? "You need it, so it’s coming home" : "It’s coming home",
    body: [
      habit,
      homeSpot
        ? `Take it straight to its spot: ${homeSpot}. Then enjoy it.`
        : "Give it a place first. Then enjoy it.",
    ],
  };
}
export const pauseFinishDone = "Done";
export const pauseFinishWaiting = "See what I’m waiting on";

/* -------------------------------------------------------------- the waiting list */

/** Where they saw it: after "Something", and after the day. */
export const seenAt: Record<Place, string> = {
  shop: "in a store",
  online: "in an online store",
  post: "in a post online",
  thrift: "at a thrift store or yard sale",
  curbside: "by the curb",
  freeTable: "at a giveaway",
  person: "that someone offered",
  home: "at home",
  other: "you saw",
};

/** Something with no name yet, by where it was: "Something by the curb". */
export const noNameAt = (place: Place | null): string => `Something ${seenAt[place ?? "other"]}`;

const seenOn = (date: DateKey, today: DateKey) =>
  date === today ? "today" : date === addDays(today, -1) ? "yesterday" : formatDate(date);

export const waitingWords = {
  title: "Things you’re waiting on",
  lede: "Nothing here is urgent.",
  dueTitle: "Ready to decide",
  laterTitle: "Later",
  /** The day, and the place unless its name says it already. "Seen yesterday, by the curb." */
  seen: (date: DateKey, place: Place | null, today: DateKey) => {
    const day = seenOn(date, today);
    if (place === "person") return `Offered ${day}.`;
    return `Seen ${day}${place && place !== "other" ? `, ${seenAt[place]}` : ""}.`;
  },
  comesUp: (date: DateKey, from: number | null | undefined, today: DateKey) =>
    `Comes up${comesBack(date, from, today)}.`,
  yourNote: "Your note",
  /** Over more than one thing they said. One alone is a sentence: "You said there's no empty …" */
  youSaid: "What you said",
  noSpot: "You said there’s no empty spot for it yet.",
  ask: "Do you still want it?",
  left: "No, I’ll leave it",
  took: "Yes, I’ll get it",
  /** Offered where a thing may be somebody else's by now. */
  gone: "It’s gone already",
  longer: "Ask me another day",
  undo: "Change my answer",
  /** Said once, after they decide. */
  done: {
    left: "You gave it time, and you let it go by. That’s a good way to choose.",
    took: "You gave it time, and you still want it. That’s a good way to choose.",
    gone: "Then there’s nothing left to decide. Giving it time was the practice.",
    longer: (date: DateKey, from: number | null | undefined, today: DateKey) =>
      `It will be on Today${comesBack(date, from, today)}.`,
  },
  empty: {
    title: "Nothing is waiting",
    body: "When something tempts you and you’re not sure, choose Wait. It will be here on the day you pick.",
    /** The name of the page it opens. */
    start: "Something is tempting me",
  },
};
