/**
 * Words for the Today screen. Lists of lines change by date: pick one with `lineFor` from core.
 */
import type {
  DayPart,
  HELP_NOW,
  RoadmapSuggestion,
  TodayAction,
  TodayMood,
  WayOut,
} from "@clearing/core";

type Lines = [string, ...string[]];
interface ActionWords {
  title: string;
  detail: string;
  /** Empty when there is nothing to press: rest is not a task. */
  button: string;
}

const wayOut: Record<WayOut, string> = {
  donate: "It was going to be donated.",
  giveTo: "It was going to someone else.",
  recycle: "It was going in the recycling.",
  bin: "It was going in the trash.",
  sell: "It was going to be sold.",
  return: "It was going back.",
};

const steps: Record<(TodayAction & { kind: "step" })["habit"], ActionWords> = {
  pause: {
    title: "Today's small step: one Pause",
    detail: "If something tempts you today, open this before you decide. You can still take it.",
    button: "Open the Pause",
  },
  sort: {
    title: "Today's small step: one small area",
    detail: "A bag, a shelf or a corner. Ten minutes, and you can stop sooner.",
    button: "Pick an area",
  },
  place: {
    title: "Today's small step: one home",
    detail: "Pick one thing you're keeping and choose the spot where it lives.",
    button: "Open your room",
  },
  safe: {
    title: "Today's small step: a clear way",
    detail: "Look at one door, path or heater. Moving things aside is enough.",
    button: "Open the safety list",
  },
};

export const today = {
  hello: {
    morning: ["Good morning", "Morning", "Hello, and good morning"],
    midday: ["Hello", "Good to see you", "Hello there"],
    afternoon: ["Good afternoon", "Hello", "Hello this afternoon"],
    evening: ["Good evening", "Evening", "Hello this evening"],
    night: ["Hello", "Hello, night owl", "Still up? Hello"],
  } satisfies Record<DayPart, Lines>,

  line: {
    first: ["One thing today. The rest can wait.", "Start here. There's no hurry."],
    day: [
      "One small thing is plenty for today.",
      "Here's one thing you could do. You choose.",
      "A little practice goes a long way. So does a rest.",
      "Small is the right size.",
    ],
    evening: [
      "Two minutes to look back, then the day is done.",
      "Whatever today was like, it belongs here.",
      "Time to put the day down.",
      "A slip or a win, it all counts the same.",
    ],
    again: [
      "Good to see you. Start anywhere.",
      "Everything is where you left it.",
      "Today is a fine day to pick this up.",
    ],
    quiet: ["All quiet. Enjoy your day.", "You're up to date.", "The day is yours."],
    done: [
      "You looked at your day. Now it can rest.",
      "That's plenty. Put your feet up.",
      "Your day has a place now, and you can leave it there.",
      "Nothing more to do. Be kind to yourself.",
    ],
  } satisfies Record<TodayMood, Lines>,

  /** `lesson` is the title of the course day a "lesson" action opens. */
  action(action: TodayAction, lesson = "", minutes = 5): ActionWords {
    switch (action.kind) {
      case "welcome":
        return {
          title: "Make Clearing yours",
          detail: "A few short questions, and you can skip most of them.",
          button: "Begin",
        };
      case "lesson":
        return {
          title: lesson || "Your next lesson",
          detail: action.started
            ? "You're part of the way through. Pick up where you stopped."
            : `A short lesson, about ${minutes} minutes.`,
          button: action.started ? "Keep going" : "Start the lesson",
        };
      case "lookBack":
        return {
          title: "Look back on today",
          detail: "What came in, what went out and how it felt. A quiet day takes one tap.",
          button: "Look back",
        };
      case "yesterday":
        return {
          title: "Write about yesterday",
          detail: "It's still open today, if you'd like to.",
          button: "Open yesterday",
        };
      case "waiting":
        return {
          title:
            action.count > 1
              ? "Some things you were waiting on"
              : action.item
                ? `Still thinking about it: ${action.item}`
                : "Something you were waiting on",
          detail: "You gave yourself time. Now you can decide, or wait longer.",
          button: action.count > 1 ? "Look at them" : "Decide",
        };
      case "maybe":
        return {
          title:
            action.count > 1
              ? "Some Maybe boxes are ready"
              : action.item
                ? `Your Maybe box: ${action.item}`
                : "A Maybe box is ready",
          detail: "One question: did you need anything from it?",
          button: action.count > 1 ? "See the boxes" : "Open the question",
        };
      case "letGo":
        return {
          title: "Has your let-go pile left?",
          detail: `${action.item ? `From: ${action.item}. ` : ""}${wayOut[action.way]}`,
          button: today.letGo.left,
        };
      case "step":
        return steps[action.habit];
      case "checkIn":
        return {
          title: "Your monthly check",
          detail: "Five short questions about how things are at home. There's no score to beat.",
          button: "Start the check",
        };
      case "rest":
        return action.until === "evening"
          ? {
              title: "Nothing needed right now",
              detail: "Your look-back will be here this evening.",
              button: "",
            }
          : {
              title: "Done for today",
              detail: "There's nothing else you need to do. Rest counts too.",
              button: "",
            };
    }
  },

  /** The two answers to "has it left?". */
  letGo: { left: "It has left", tomorrow: "Ask me tomorrow" },

  moreTitle: "If you'd like to do more",
  helpNow: {
    title: "Help right now",
    items: {
      tempted: { title: "Something is tempting me", detail: "Take a Pause before you decide" },
      sort: { title: "I want to sort a small area", detail: "One spot, a few minutes" },
      stuck: { title: "I'm stuck on one thing", detail: "Find a thought that helps" },
    } satisfies Record<(typeof HELP_NOW)[number]["kind"], { title: string; detail: string }>,
  },
  links: { tools: "All tools", help: "Talk to someone", settings: "Settings" },

  /** The one gentle suggestion about the roadmap. `habit` is the habit's title. */
  suggestion(reason: RoadmapSuggestion["reason"], habit: string) {
    const why: Record<RoadmapSuggestion["reason"], string> = {
      wayNotClear: "Your safety list has something open that could block the way or start a fire.",
      cameIn: "Your look-backs show things coming in on several days lately.",
      noSpot: "A few times lately, there wasn't a spot for something new.",
      hardToDecide:
        "Your last few sorts felt hard. A little more practice, in smaller bits, may help.",
    };
    return {
      title: "Would you like to change your roadmap?",
      detail: `${why[reason]} You could put this first: ${habit}.`,
      yes: "Put it first",
      no: "Leave it as it is",
    };
  },
};
