/** Every word in "Something is tempting me" (S3), the practice trip and the waiting list. */
import { addDays, formatDate } from "@clearing/core";
import type {
  DateKey,
  Feeling,
  PauseAnswer,
  PauseHelp,
  PauseLength,
  PauseOutcome,
  PauseQuestionId,
  PauseRecord,
  Place,
  Route,
  RuleOffer,
  VerdictReason,
  WaitDay,
  Weighed,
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

/** "$89", "$12.50", "$1,250". */
export function priceLabel(price: number): string {
  const [whole = "0", cents] = price.toFixed(price % 1 ? 2 : 0).split(".");
  return `$${whole.replace(/\B(?=(\d{3})+$)/g, ",")}${cents ? `.${cents}` : ""}`;
}
/** The thing with its price beside it, wherever it comes up again: "Winter coat, $89". */
export const withPrice = (name: string, price: number | null | undefined): string =>
  price ? `${name}, ${priceLabel(price)}` : name;

/* ------------------------------------------------------------- lists of choices */

/** In an order that also sits well as chips: short ones share a line. */
export const placeLabels: Labels<Place> = {
  shop: { label: "In a store" },
  online: { label: "Online store" },
  curbside: { label: "By the curb" },
  home: { label: "At home" },
  post: { label: "Marketplace or free post" },
  thrift: { label: "Thrift store or yard sale" },
  freeTable: { label: "Free table or giveaway" },
  person: { label: "Someone is offering it" },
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
  angry: { label: "Angry" },
  ashamed: { label: "Ashamed" },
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
  full: { label: "A few more questions", detail: "One at a time. You can skip any." },
  trip: { label: "Practice trip", detail: "Go, look, and leave with empty hands." },
};
export const outcomeLabels: Labels<PauseOutcome> = {
  left: { label: "Leave it" },
  waiting: { label: "Wait" },
  took: { label: "Get it" },
};
/** Nothing in a cart is left behind, or picked up. */
const onlineOutcomeLabels: Labels<PauseOutcome> = {
  left: { label: "Don’t buy it" },
  waiting: { label: "Wait" },
  took: { label: "Buy it" },
};
const tripOutcomeLabels: Labels<"left" | "took"> = {
  left: { label: "I left with empty hands" },
  took: { label: "Something came with me" },
};
/** The last choice, for this kind. Pair with `pauseChoices` in core. */
export const outcomeOptions = (length: PauseLength, online = false) =>
  length === "trip"
    ? toOptions(tripOutcomeLabels)
    : toOptions(online ? onlineOutcomeLabels : outcomeLabels);

/* --------------------------------------------------------------------- the steps */

export const pauseWords = {
  ...flowWords,
  start: {
    title: "Something is tempting me",
    lede: "Take a minute before it comes home. You can still get it.",
    /** Over the two longer ways. The question itself is `spot`. */
    moreTitle: "If you have more time",
    /** One of those left half-way: it comes first. Then the question is about something new. */
    carryOn: "Continue the one you started",
    another: "Something else: where would it live?",
    startAnother: "Start a new one",
  },
  resume: { ...flowWords.resume, title: "You started one before" },

  /** Always on screen, on every step before the choice. */
  toChoice: "I’ve decided",
  /** Under the choice, whichever way their answers lean. */
  toTalk: "Think a bit longer",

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
    /** Said to a yes. A no needs no answer. */
    lostSaid: "Of course you’d want it back.",
  },
  /** "A few more questions": one on each page, and each is the title of it. */
  questions: {
    ask: {
      alreadyHave: "Do you already have something like it?",
      useSoon: "Will you use it in the next month?",
      whereLive: "Is there an empty spot for it?",
      canPay: "Can you pay for it without borrowing?",
      getLater: "Could you get one later if you needed it?",
      whichRoom: "Which room would it go in?",
      /** Over what they want that room for, in their own words. */
      helpsGoal: "Would it help with this?",
      replacesLost: "Is it to replace something you lost?",
    } satisfies Record<PauseQuestionId | "whichRoom", string>,
    noRoom: "None of these",
  },
  verdict: {
    reasonsLabel: "What you said",
    /** Where the answers lean one way, and these are the ones that do. */
    becauseLabel: "Because you said",
    reasons: {
      useSoon: "You’d use it in the next month.",
      hasSpot: "There’s an empty spot for it.",
      noneLikeIt: "You don’t have one like it.",
      helpsGoal: "It would help with the room.",
      haveOne: "You already have something like it.",
      notSoon: "You don’t expect to use it in the next month.",
      noSpot: "There’s no empty spot for it yet.",
      canGetLater: "You could get one later.",
      cantGetLater: "You don’t think you could get one later.",
      notGoal: "It wouldn’t help with the room.",
      canPay: "You can pay for it without borrowing.",
      cantPay: "You’d have to borrow to pay for it.",
      replacesLost: "It would replace something you lost.",
    } satisfies Record<VerdictReason, string>,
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
    another: "Show me another",
    ready: "I’m ready",
  },
  urgeAgain: {
    title: "How strong is it now?",
    help: "Lower, the same or higher: all three are useful to know.",
    ratingLabel: "The pull now",
    /** Under the two glasses, side by side where they decide. */
    before: "Before",
    now: "Now",
    /** Said when the pull got smaller. When it didn't, the two glasses are enough. */
    eased: "It got smaller with a little time.",
  },
  choice: {
    title: "What will you do?",
    label: "What will you do?",
    waitLabel: "When do you want to choose?",
    days: {
      today: "Later today",
      tomorrow: "Tomorrow",
      week: "In a week",
    } satisfies Record<WaitDay, string>,
    ownDate: "Pick a day",
    dateLabel: "The day",
    noteLabel: "A note to yourself for that day",
    notePlaceholder: "Such as measure the shelf first",
    save: "Save",
    missing: "Pick one first, and then save.",
    missingDate: "Pick a day first, and then save.",
  },
  /** Asked once it is all saved, after the quick way. All of it can stay blank. */
  notes: {
    itemLabel: "What was it?",
    itemHelp: "You can leave this blank.",
    placeLabel: "Where were you?",
    /** When it is coming home, it isn't in the past. */
    took: {
      itemLabel: "What is it?",
      itemHelp: "You can leave this blank.",
      placeLabel: "Where were you?",
    },
    /** When it can wait, the thing is still there. */
    waiting: {
      itemLabel: "What is it?",
      itemHelp: "So you know it when it comes back. You can leave this blank.",
      placeLabel: "Where is it?",
    },
  },
  /** Once, after the second time online or at night. */
  ruleOffer: {
    label: "A rule for next time, if you like",
    rules: {
      online: "Things wait in the cart until morning.",
      night: "What I want at night waits until morning.",
    } satisfies Record<RuleOffer, string>,
    save: "Make this my rule",
    said: "Your rule is saved. You’ll see it next time something tempts you.",
  },
  /** It is coming home, and they said there is no empty spot. It is only a question. */
  makeRoom: {
    label: "What would have to leave first?",
    placeholder: "Such as the old lamp",
    plan: "Plan for it to leave",
    said: "It leaves tomorrow. You’ll find it under What’s waiting.",
    undo: "Take it off the plan",
  },
};

/**
 * The title over the choice. Which way their own answers lean, and never what they need or could do
 * without: nobody asked the app that.
 */
export function choiceTitle(weighed: Weighed | null, online = false): string {
  if (weighed?.verdict === "needed")
    return `Your answers lean toward ${online ? "buying" : "getting"} it`;
  if (weighed?.verdict === "notNeeded")
    return `Your answers lean toward ${online ? "not buying" : "leaving"} it`;
  return weighed?.bothWays ? "Your answers go both ways" : pauseWords.choice.title;
}

const spotLine = (answer: PauseAnswer, spot: string) =>
  ({
    yes: spot
      ? `You said there’s an empty spot for it: ${spot}.`
      : "You said there’s an empty spot for it.",
    no: "You said there’s no empty spot for it yet.",
    unsure: "You weren’t sure where it would live.",
  })[answer];

const LOST = "You said it would replace something you lost.";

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
    help: "Practice wanting something and leaving it.",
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

type Finished = Pick<
  PauseRecord,
  "outcome" | "practiceTrip" | "homeSpot" | "waitUntil" | "waitFrom" | "answers"
> & {
  /** It is in an online store: nothing was left behind, and it comes in the mail. */
  online?: boolean;
};

/** "18:00" for a moment in time, the way settings keep a time. */
const clockOf = (at: number) => {
  const d = new Date(at);
  return clockLabel(`${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`);
};

/** "today after 6:00 PM", "tomorrow", "on Tuesday, January 12". */
const backOn = (until: DateKey, from: number | null | undefined, today: DateKey) =>
  until === today && from ? `today after ${clockOf(from)}` : onDay(until, today);

/** The last screen. Leaving it, waiting and getting it are written with the same care. */
export function pauseFinish(pause: Finished, today: DateKey): { title: string; body: string[] } {
  const { outcome, practiceTrip, homeSpot, waitUntil, waitFrom, answers, online } = pause;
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
      title: online ? "You didn’t buy it" : "You left it",
      body: ["If it tugs at you later on, that’s normal. It’s often quieter by tomorrow."],
    };
  if (outcome === "waiting")
    return {
      title: "It can wait",
      body: [
        `It comes back ${backOn(waitUntil ?? today, waitFrom, today)}. You’ll find it under What’s waiting.`,
      ],
    };
  // By their own answer it has nowhere to go: the page asks what could leave.
  if (answers.whereLive === "no") return { title: "It’s coming home", body: [] };
  const line = homeSpot
    ? `${online ? "When it comes, take" : "Take"} it straight to its spot: ${homeSpot}.`
    : `${online ? "When it comes, give" : "Give"} it a place first.`;
  return { title: "It’s coming home", body: [`${line} Then enjoy it.`] };
}
export const pauseFinishDone = "Done";
export const pauseFinishWaiting = "See what’s waiting";

/* --------------------------------------------------------------- what's waiting */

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
  title: "What’s waiting",
  dueTitle: "Ready to decide",
  laterTitle: "To decide later",
  leavingTitle: "On its way out",
  boxesTitle: "Maybe boxes",
  /** The day, and the place unless its name says it already. "Seen yesterday, by the curb." */
  seen: (date: DateKey, place: Place | null, today: DateKey) => {
    const day = seenOn(date, today);
    if (place === "person") return `Offered ${day}.`;
    return `Seen ${day}${place && place !== "other" ? `, ${seenAt[place]}` : ""}.`;
  },
  comesUp: (date: DateKey, from: number | null | undefined, today: DateKey) =>
    `Comes back ${backOn(date, from, today)}.`,
  yourNote: "Your note",
  /** Over more they said. What stood in the way is a sentence: "You said there's no empty …" */
  youSaid: "What you said",
  /** What stood in the way that day, when that is all they said. Empty without. */
  inTheWay: ({ cantPay, noSpot }: { cantPay?: boolean; noSpot?: boolean }): string => {
    const said = [
      cantPay ? "you’d have to borrow to pay for it" : "",
      noSpot ? "there’s no empty spot for it yet" : "",
    ].filter(Boolean);
    return said.length ? `You said ${said.join(", and ")}.` : "";
  },
  ask: "Do you still want it?",
  /** The same on Today, where two of them stand side by side. */
  left: "No, leave it",
  took: "Yes, get it",
  /** For a thing in an online store. */
  online: { left: "No, don’t buy it", took: "Yes, buy it" },
  /** Offered where a thing may be somebody else's by now. */
  gone: "It’s gone already",
  /** Beside every answer, for all that waits. */
  notToday: "Not today",
  longer: "Pick another day",
  /** Takes the answer back, here and on Today. */
  undo: "Undo",
  /** Said once, after they decide. */
  done: {
    left: "You gave it time, and it stays where it is.",
    took: "You gave it time, and you still want it.",
    gone: "Then there’s nothing left to decide.",
    notToday: "That’s fine. It will be here tomorrow.",
    longer: (date: DateKey, from: number | null | undefined, today: DateKey) =>
      `It comes back ${backOn(date, from, today)}.`,
  },
  empty: {
    title: "Nothing is waiting",
    body: "What you’re not sure about, what’s going to leave the house and your Maybe boxes are listed here, each with its day.",
  },
};
