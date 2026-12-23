/** Every word in the Pause (S3), the practice trip and the waiting list. */
import { addDays, formatDate } from "@clearing/core";
import type {
  DateKey,
  Feeling,
  PauseAnswer,
  PauseLength,
  PauseOutcome,
  PauseQuestionId,
  PauseRecord,
  PauseVerdict,
  Place,
  Rating10,
  Route,
  VerdictReason,
} from "@clearing/core";
import { toOptions } from "./options";
import type { Labels } from "./options";

export { toOptions } from "./options";
export type { Labels } from "./options";

/** "today", "tomorrow", or "on Tuesday, January 12". */
export function onDay(date: DateKey, today: DateKey): string {
  if (date === today) return "today";
  if (date === addDays(today, 1)) return "tomorrow";
  return `on ${formatDate(date)}`;
}

/* ------------------------------------------------------------- lists of choices */

export const placeLabels: Labels<Place> = {
  shop: { label: "In a store" },
  online: { label: "Online" },
  thrift: { label: "Thrift store or yard sale" },
  curbside: { label: "By the curb" },
  freeTable: { label: "Free table or giveaway" },
  person: { label: "Someone is offering it" },
  home: { label: "At home" },
  other: { label: "Somewhere else" },
};
export const routeLabels: Labels<Route> = {
  bought: { label: "I'd buy it" },
  free: { label: "It's free" },
  gift: { label: "It's a gift" },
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
export const lengthLabels: Labels<PauseLength> = {
  quick: {
    label: "Quick pause",
    detail: "Three short questions. Good when you're standing there.",
  },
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
/** The last choice, for this kind of Pause. Pair with `pauseChoices` in core. */
export const outcomeOptions = (length: PauseLength) =>
  length === "trip" ? toOptions(tripOutcomeLabels) : toOptions(outcomeLabels);

/* --------------------------------------------------------------------- the steps */

export const pauseWords = {
  name: "Pause",
  start: {
    title: "Something is tempting me",
    lede: "Take a minute before you decide. You can still take it.",
    lengthLabel: "What would help right now?",
    go: "Start",
  },
  /** Asked when an unfinished Pause was kept. */
  resume: {
    title: "You have a Pause open",
    body: "You stopped part of the way through. You can pick it up where you were, or start again.",
    carryOn: "Pick it up",
    startAgain: "Start again",
  },
  /** Asked when they close a Pause before the choice. */
  close: {
    title: "Stop here?",
    body: "Nothing is saved yet. You can keep your place and come back, or leave without saving.",
    keep: "Keep my place",
    leave: "Leave without saving",
    stay: "Carry on",
  },

  next: "Next",
  skip: "Skip",
  /** Always on screen, on every step before the choice. */
  toChoice: "I've decided",
  /** In a quick pause, for someone who wants more. */
  toFull: "Help me think it through",
  progress: (step: number, steps: number) => `Step ${step} of ${steps}`,

  item: {
    title: "What is it?",
    help: "A word or two is plenty. You can leave this blank.",
    itemLabel: "The thing",
    itemPlaceholder: "For example, a blue lamp",
    placeLabel: "Where are you?",
    routeLabel: "How would it come in?",
    priceLabel: "Price",
    priceHelp: "Leave this blank if it's free or you don't know.",
    priceError: "Type a number, like 12.50, or leave this blank.",
    photoAdd: "Add a photo",
    photoRemove: "Remove the photo",
    photoNote: "The photo stays on this device. It isn't in your backups.",
    photoLabel: (item: string) => (item ? `Your photo of ${item}` : "Your photo"),
  },
  spot: {
    title: "Where exactly would it live?",
    help: "Picture the room, then the shelf or hook. Is that spot empty right now?",
    choiceLabel: "Is there a spot for it?",
    choices: {
      yes: { label: "Yes, and it's empty" },
      no: { label: "There's no spot yet" },
      unsure: { label: "I'm not sure" },
    } satisfies Labels<PauseAnswer>,
    spotLabel: "The spot",
    spotPlaceholder: "For example, the hook by the back door",
  },
  questions: {
    title: "Four quick questions",
    help: 'Skip any you like. "Not sure" is a fine answer.',
    ask: {
      alreadyHave: "Do you already have something like it?",
      useSoon: "Will you use it in the next month?",
      whereLive: "Where exactly would it live?",
      getLater: "Could you get one later if you needed it?",
      helpsGoal: "Does it help with the room you're working on?",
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
    help: "That comes from your answers. You know more than the app does, so change it if it's wrong.",
    reasonsLabel: "What you said",
    reasons: {
      useSoon: "You'd use it in the next month.",
      hasSpot: "It has a place to live.",
      noneLikeIt: "You don't have one like it.",
      helpsGoal: "It helps with your room.",
      haveOne: "You already have something like it.",
      notSoon: "You don't expect to use it in the next month.",
      noSpot: "It doesn't have a place to live yet.",
      canGetLater: "You could get one later.",
      notGoal: "It doesn't help with your room.",
    } satisfies Record<VerdictReason, string>,
    noReasons: "You skipped most of the questions, so there isn't much to go on. That's fine.",
    changeLabel: "What do you think?",
  },
  urge: {
    title: "How strong is the pull?",
    help: "There's no right number. Noticing it is the point.",
    ratingLabel: "The pull right now",
    low: "no pull",
    high: "as strong as it gets",
    beliefsLabel: "What is it about? Pick any that fit, or none.",
    feelingLabel: "How are you feeling?",
  },
  reframes: {
    title: "Another way to look at it",
    help: "Read one slowly. If it doesn't fit, leave it and try the next.",
    helps: "This one helps",
    another: "Show me different ones",
    noMore: "Those are all the ones that fit this. The full set is in your tools.",
    ownWords: "In your own words",
    evidence: "From your own notes",
  },
  ride: {
    title: "Ride it out, if you like",
    lines: [
      "A pull is a bit like a wave. It builds, it peaks and it eases, even if you do nothing about it.",
      "Put the thing down, or look away from the screen. Let your shoulders drop.",
      "Breathe out slowly. Notice where in your body you feel the pull, and let it be there.",
      "There's no clock here. Stay as long as you want.",
    ],
    ready: "I'm ready",
    skip: "Skip this",
  },
  urgeAgain: {
    title: "How strong is it now?",
    help: "Lower, the same or higher: all three are useful to know.",
    ratingLabel: "The pull now",
    /** Shown under the rating once both numbers are in. */
    reply(before: Rating10 | null, after: Rating10): string {
      if (before === null) return "Good to know. You can decide with a pull or without one.";
      if (after < before)
        return `It went from ${before} to ${after}, and all you did was give it some time.`;
      if (after === before)
        return "It's the same as before. Some pulls take longer. You can still choose with it there.";
      return "It's stronger than before. That happens, and it doesn't get to decide for you.";
    },
  },
  choice: {
    title: "You decide",
    help: "All three are fine. Stopping to choose is the practice.",
    /** Instead of `help` when they need it. */
    helpNeeded: "You have a use for it and a place for it. Taking it is a good, ordinary choice.",
    label: "What will you do?",
    waitLabel: "When do you want to choose?",
    tomorrow: "Tomorrow",
    week: "In a week",
    ownDate: "Pick a day",
    dateLabel: "The day",
    dateError: "Pick a day after today.",
    noteLabel: "A note to yourself for that day",
    notePlaceholder: "For example, measure the shelf first",
    save: "Save",
    missing: "Pick one to finish.",
    missingDate: "Pick a day to finish.",
  },
};

/** What a practice trip says instead, on the steps it shares with a Pause. */
export const tripWords = {
  trip: {
    title: "A practice trip",
    help: "Go somewhere that tempts you, look around, and leave with empty hands. It's practice, like scales on a piano.",
    steps: [
      "Pick a place that pulls at you a little. Leave the hardest one for another day.",
      "Leave your cards and big bags at home, if that helps.",
      "Look at whatever you like. Pick things up. Notice the pull.",
      "Walk out with what you walked in with.",
    ],
    placeLabel: "Where will you go?",
    next: "I'm there",
  },
  urge: { ...pauseWords.urge, title: "How strong is the pull here?" },
  ride: {
    ...pauseWords.ride,
    title: "Stay with it, then go",
    lines: [
      "Stand near the thing that pulls the most. You don't have to argue with it.",
      "Breathe out slowly. Let the pull be there without doing anything about it.",
      "When you're ready, walk out. Slowly is fine.",
    ],
    ready: "I'm outside",
  },
  urgeAgain: { ...pauseWords.urgeAgain, title: "How strong is it now you're outside?" },
  choice: {
    ...pauseWords.choice,
    title: "How did it end?",
    help: "Both are fine. You went, and you noticed.",
    label: "How did it end?",
    itemLabel: "What caught your eye?",
    missing: "Pick one to finish.",
  },
};

/** The words for a step, for this kind of Pause. */
export const pauseStepWords = (length: PauseLength) =>
  length === "trip" ? { ...pauseWords, ...tripWords } : pauseWords;

/* ------------------------------------------------------------------- the finish */

/** The same line after every choice, because the same thing was done well. */
const HABIT = "You stopped, you looked, and you chose. That's the habit.";

type Finished = Pick<
  PauseRecord,
  "outcome" | "practiceTrip" | "place" | "homeSpot" | "waitUntil" | "verdict"
>;

/** The last screen. Leaving it, waiting and taking it are written with the same care. */
export function pauseFinish(pause: Finished, today: DateKey): { title: string; body: string[] } {
  const { outcome, practiceTrip, place, homeSpot, waitUntil, verdict } = pause;
  if (practiceTrip)
    return outcome === "left"
      ? {
          title: "Empty hands, on purpose",
          body: [
            "You went, you looked, and you left with what you came with.",
            "If it still tugs at you tonight, that's normal. Notice how it is by tomorrow.",
          ],
        }
      : {
          title: "Something came home",
          body: [
            "You went, you looked, and one thing came with you. You saw how that happened, and you wrote it down. That's worth as much as empty hands.",
            "Give it a place, and enjoy it. Next time, you could try a place that pulls a little less.",
          ],
        };
  if (outcome === "left")
    return {
      title: "You left it",
      body: [
        HABIT,
        "If it tugs at you later on, that's normal. It tends to be quieter by tomorrow.",
      ],
    };
  if (outcome === "waiting")
    return {
      title: "It can wait",
      body: [
        HABIT,
        `It will be on your list ${waitUntil ? onDay(waitUntil, today) : "when you want it"}. You don't have to hold it in your head until then.`,
      ],
    };
  const arriving = place === "online" ? "When it arrives" : "When you get in";
  return {
    title:
      verdict === "needed" ? "You need it, so it's coming with you" : "It's coming home with you",
    body: [
      HABIT,
      homeSpot
        ? `${arriving}, take it straight to its spot: ${homeSpot}. Then enjoy it.`
        : `${arriving}, give it a place before anything else. Then enjoy it.`,
    ],
  };
}
export const pauseFinishDone = "Done";
export const pauseFinishWaiting = "See my waiting list";

/* -------------------------------------------------------------- the waiting list */

export const waitingWords = {
  title: "Waiting list",
  lede: "Things you chose to think about. Nothing here is urgent.",
  dueTitle: "Ready to decide",
  laterTitle: "Later",
  noName: "Something you saw",
  comesUp: (date: DateKey, today: DateKey) => `Comes up ${onDay(date, today)}`,
  yourNote: "Your note",
  ask: "Do you still want it?",
  left: "No, I'll leave it",
  took: "Yes, I'll get it",
  longer: "Ask me another day",
  longerDate: "When?",
  /** Said once, after they decide. */
  done: {
    left: "You gave it time, and you let it go by. That's a good way to choose.",
    took: "You gave it time, and you still want it. That's a good way to choose.",
    longer: (date: DateKey, today: DateKey) => `It will come up again ${onDay(date, today)}.`,
  },
  empty: {
    title: "Nothing is waiting",
    body: "When you're not sure about something, choose Wait in a Pause. It will be here on the day you pick.",
    start: "Start a Pause",
  },
};
