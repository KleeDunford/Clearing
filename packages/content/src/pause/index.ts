/** Every word in the Pause (S3), the practice trip, the waiting list, and the question a week later. */
import { addDays, formatDate, lineFor } from "@clearing/core";
import type {
  DateKey,
  EndedUp,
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
import { evidenceLine, reframeWords } from "../reframes";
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
  online: { label: "Online" },
  home: { label: "At home" },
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
export const verdictLabels: Labels<PauseVerdict> = {
  needed: { label: "I need it" },
  between: { label: "It could go either way" },
  notNeeded: { label: "I could do without it" },
};
/** The quick one has no name: it is what "Something is tempting me" opens with. */
export const lengthLabels: Labels<Exclude<PauseLength, "quick">> = {
  full: { label: "Think it through", detail: "A few more questions, for a strong pull." },
  trip: { label: "Practice trip", detail: "Go, look, and leave with empty hands." },
};
export const outcomeLabels: Labels<PauseOutcome> = {
  left: { label: "Leave it", detail: "It stays where it is." },
  waiting: { label: "Wait", detail: "It goes on a list, and you choose another day." },
  took: { label: "Take it", detail: "It comes home with you." },
};
const tripOutcomeLabels: Labels<"left" | "took"> = {
  left: { label: "I left with empty hands" },
  took: { label: "Something came with me" },
};
/** Where a thing may be somebody else's by tomorrow, waiting says so. */
const waitingForNow = {
  label: outcomeLabels.waiting.label,
  detail: "It goes on a list for later. It may be gone by then.",
};
/** The last choice, for this kind of Pause. Pair with `pauseChoices` and `waitingAt` in core. */
export const outcomeOptions = (length: PauseLength, mayBeGone = false) =>
  length === "trip"
    ? toOptions(tripOutcomeLabels)
    : toOptions(mayBeGone ? { ...outcomeLabels, waiting: waitingForNow } : outcomeLabels);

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
  resume: { ...flowWords.resume, title: "You started a Pause" },

  /** Always on screen, on every step before the choice. */
  toChoice: "I’ve decided",
  /** In a quick pause, for someone who wants more. */
  toFull: "Help me think it through",

  item: {
    title: "What is it?",
    help: "A word or two is plenty. You can leave this blank.",
    itemLabel: "The thing",
    itemPlaceholder: "Such as a lamp",
    placeLabel: "Where are you?",
    routeLabel: "How would it come in?",
    priceLabel: "Price",
    priceHelp: "Leave this blank if you don’t know.",
    /** Said when they go on and what is in the box is no price. */
    priceNeeds: "Type the price as a number, like 12.50, or leave it blank.",
  },
  spot: {
    title: "Where would it live?",
    help: "Picture the room, then the shelf or hook. Is that spot empty right now?",
    choiceLabel: "Is there a spot for it?",
    choices: {
      yes: { label: "Yes, and it’s empty" },
      no: { label: "There’s no empty spot yet" },
      unsure: { label: "I’m not sure" },
    } satisfies Labels<PauseAnswer>,
    spotLabel: "The spot",
    spotPlaceholder: "Such as the hall hook",
  },
  questions: {
    title: "A few quick questions",
    help: "Skip any you like. “Not sure” is a fine answer.",
    ask: {
      alreadyHave: "Do you already have something like it?",
      useSoon: "Will you use it in the next month?",
      whereLive: "Where exactly would it live?",
      getLater: "Could you get one later if you needed it?",
      helpsGoal: "Does it help with the room you’re working on?",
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
    help: "That’s what your answers add up to. Change it if it’s wrong.",
    reasonsLabel: "What you said",
    reasons: {
      useSoon: "You’d use it in the next month.",
      hasSpot: "It has a place to live.",
      noneLikeIt: "You don’t have one like it.",
      helpsGoal: "It helps with your room.",
      haveOne: "You already have something like it.",
      notSoon: "You don’t expect to use it in the next month.",
      noSpot: "It doesn’t have a place to live yet.",
      canGetLater: "You could get one later.",
      cantGetLater: "You don’t think you could get one later.",
      notGoal: "It doesn’t help with your room.",
    } satisfies Record<VerdictReason, string>,
    /** After the others, when some answers were "Not sure". */
    unsure: "You weren’t sure about the rest.",
    changeLabel: "What do you think?",
  },
  urge: {
    title: "How strong is the pull?",
    help: "There’s no right number. Noticing it is the point.",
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
    help: "All three are fine.",
    /** Instead of `help` when they need it. */
    helpNeeded: "It sounds like you need this one. Taking it is a good, ordinary choice.",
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
    notePlaceholder: "For example, measure the shelf first",
    save: "Save",
    missing: "Pick one, and it’s saved.",
    missingDate: "Pick when you want to choose, and it’s saved.",
  },
  /** Asked once it is all saved, after a quick Pause. All of it can stay blank. */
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
};

const spotLine = (answer: PauseAnswer, spot: string) =>
  ({
    yes: spot
      ? `You said there’s an empty spot for it: ${spot}.`
      : "You said there’s an empty spot for it.",
    no: "You said there’s no empty spot for it yet.",
    unsure: "You weren’t sure where it would live.",
  })[answer];

/**
 * What stands over the three choices: something of theirs, under a small label, or one plain line.
 * It says back what they said and adds nothing.
 */
export function pauseHelpWords(help: PauseHelp): { label: string; own: string } | { line: string } {
  switch (help.kind) {
    case "rule":
      return { label: reframeWords.ruleTitle, own: help.text };
    case "hope":
      return { label: reframeWords.whyTitle, own: help.text };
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
    help: "This is practice at wanting something and letting it be.",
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
    help: "Both are fine. You went, and you noticed.",
    label: "How did it end?",
    itemLabel: "What caught your eye?",
    missing: "Pick one, and it’s saved.",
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
  "outcome" | "practiceTrip" | "homeSpot" | "waitUntil" | "verdict"
>;

/** The last screen. Leaving it, waiting and taking it are written with the same care. */
export function pauseFinish(pause: Finished, today: DateKey): { title: string; body: string[] } {
  const { outcome, practiceTrip, homeSpot, waitUntil, verdict } = pause;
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
            "You went, you looked, and something came with you. You noticed how that happened, and that’s worth as much as empty hands.",
            "Give it a place, and enjoy it. You can go again any time, and an easier place counts the same.",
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
        waitUntil === today
          ? "It will be on Today until you decide. You don’t have to hold it in your head."
          : `${waitUntil ? `It will come up ${onDay(waitUntil, today)}` : "It’s on your list"}. You don’t have to hold it in your head until then.`,
      ],
    };
  return {
    title: verdict === "needed" ? "You need it, so it’s coming home" : "It’s coming home",
    body: [
      habit,
      homeSpot
        ? `Once it’s through the door, take it straight to its spot: ${homeSpot}. Then enjoy it.`
        : "Once it’s through the door, give it a place first. Then enjoy it.",
    ],
  };
}
export const pauseFinishDone = "Done";
export const pauseFinishWaiting = "See what I’m waiting on";

/* -------------------------------------------------------------- the waiting list */

export const waitingWords = {
  title: "Things you’re waiting on",
  lede: "You chose to give these some time. Nothing here is urgent.",
  dueTitle: "Ready to decide",
  laterTitle: "Later",
  noName: "Something you saw",
  comesUp: (date: DateKey, today: DateKey) => `Comes up ${onDay(date, today)}`,
  /** For one whose day has come, however long ago. */
  chosen: (date: DateKey, today: DateKey) =>
    date === today
      ? "You picked today for this."
      : `You picked ${formatDate(date)}. It can still wait, if you like.`,
  yourNote: "Your note",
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
    longer: (date: DateKey, today: DateKey) => `It will come up again ${onDay(date, today)}.`,
  },
  empty: {
    title: "Nothing is waiting",
    body: "When you’re not sure about something, choose Wait in a Pause. It will be here on the day you pick.",
    start: "Start a Pause",
  },
};

/* ------------------------------------------------------- a week later, on Today */

/**
 * For a thing that came home when there was no empty spot for it. Asked once, about a week after
 * (core's `thingToAskAbout`), and answered with `answerEndedUp`. Every answer is as good as the
 * others, and "skip" is too.
 */
export const endedUpWords = {
  /** `item` is empty when they gave it no name, or keep names off Today. */
  ask: (item: string) => (item ? `Where did “${item}” end up?` : "Where did it end up?"),
  detail: "There was no empty spot for it when it came home.",
  answers: {
    hasPlace: { label: "It has a place now" },
    notYet: { label: "Not yet" },
    leftAgain: { label: "It left again" },
  } satisfies Labels<EndedUp>,
  skip: "Don’t ask about this",
  /** Said once in place of the question. */
  said: {
    hasPlace: "Good to know. A thing with a place is easier to find, and to use.",
    notYet: "That’s all right. When you feel like it, pick the spot first and make room there.",
    leftAgain: "So it came, and it went. It was up to you both times.",
  } satisfies Record<EndedUp, string>,
  /** Under the answer "Not yet", for someone who feels like it now. */
  makeRoom: { label: "Sort a small area", route: "/sort" },
};
