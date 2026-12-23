/**
 * Words for the Today screen. Lists of lines change by date: pick one with `lineFor` from core.
 */
import { formatDate } from "@clearing/core";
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
    title: "Today’s step: one Pause",
    detail: "If something tempts you, start here before you decide. You can still take it.",
    button: "Start a Pause",
  },
  sort: {
    title: "Today’s step: one small area",
    detail: "A bag, a shelf or a corner. Ten minutes, and you can stop sooner.",
    button: "Pick an area",
  },
  place: {
    title: "Today’s step: a spot for one thing",
    detail: "Pick one thing you’re keeping and choose where it lives.",
    button: "Open your room",
  },
  safe: {
    title: "Today’s step: a clear way",
    detail: "Look at one door, path or heater. Moving things aside is enough.",
    button: "Open the safety list",
  },
};

export const today = {
  hello: {
    morning: ["Good morning", "Hello", "Good to see you"],
    midday: ["Hello", "Hello there", "Good to see you"],
    afternoon: ["Good afternoon", "Hello", "Good to see you"],
    evening: ["Good evening", "Hello", "Good to see you"],
    night: ["Hello", "Hello there", "Good to see you"],
  } satisfies Record<DayPart, Lines>,

  line: {
    first: ["One thing today. The rest can wait.", "Start here. There’s no hurry."],
    day: [
      "One small thing is plenty for today.",
      "Here’s one thing you could do today.",
      "A little practice is enough. So is a rest.",
      "Small is the right size.",
    ],
    evening: [
      "Two minutes, then the day is done.",
      "Whatever today was like, it belongs here.",
      "Time to put the day down.",
      "Hard day or easy day, it all counts the same.",
    ],
    again: [
      "Start anywhere you like.",
      "Everything is where you left it.",
      "One small thing is enough to begin with.",
    ],
    quiet: ["All quiet for now.", "The rest of the day is yours.", "No hurry about anything."],
    done: [
      "You looked at your day. Now it can rest.",
      "That’s plenty. Put your feet up.",
      "Your day has a place now, and you can leave it there.",
      "You did what you came to do.",
    ],
  } satisfies Record<TodayMood, Lines>,

  /** `lesson` is the title of the course day a "lesson" action opens. */
  action(action: TodayAction, lesson = "", minutes = 5): ActionWords {
    switch (action.kind) {
      case "welcome":
        return {
          title: "Find where to start",
          detail: action.started
            ? "Your answers are kept. Pick up where you stopped."
            : "A few short questions. You can skip nearly all of them.",
          button: action.started ? "Keep going" : "Begin",
        };
      case "lesson":
        return {
          title: lesson || "Your next lesson",
          detail: action.started
            ? "You’re part of the way through. Pick up where you stopped."
            : `A short lesson, about ${minutes} minutes.`,
          button: action.started ? "Keep going" : "Start the lesson",
        };
      case "lookBack":
        return action.started
          ? {
              title: "You started looking back on today",
              detail: "What you wrote is here. Pick up where you stopped.",
              button: "Keep going",
            }
          : {
              title: "Look back on today",
              detail: "What came in, what went out, how it felt. One tap on a quiet day.",
              button: "Look back",
            };
      case "yesterday":
        return action.started
          ? {
              title: `You started writing about ${formatDate(action.date, { weekday: "long" })}`,
              detail: "What you wrote is here, and it’s still open today.",
              button: "Keep going",
            }
          : {
              title: "Write about yesterday",
              detail: "It’s still open today, if you’d like to.",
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
          detail:
            action.count > 1
              ? "One question for each: did you need anything from it?"
              : "One question: did you need anything from it?",
          button: action.count > 1 ? "See the boxes" : "Open the question",
        };
      case "letGo":
        return {
          title: "Has your let-go pile left?",
          detail: `${action.item ? `Things from “${action.item}”. ` : ""}${wayOut[action.way]}`,
          button: today.letGo.left,
        };
      case "step":
        return steps[action.habit];
      case "checkIn":
        return {
          title: "Your monthly check",
          detail: "Five short questions about how things are at home. There’s no score.",
          button: "Start the check",
        };
      case "rest":
        return action.until === "evening"
          ? {
              title: "Nothing you need to do",
              detail: "Your look-back will be here tonight.",
              button: "",
            }
          : {
              title: "Done for today",
              detail: "There’s nothing else you need to do. Rest counts too.",
              button: "",
            };
    }
  },

  /** The answers to "has it left?", by core's `answerLetGo`. */
  letGo: {
    left: "It has left",
    tomorrow: "Ask me tomorrow",
    kept: "I’m keeping it",
    /** Said once in place of the question, with a way back. */
    said: {
      left: "Written down: it has left.",
      tomorrow: "Clearing will ask again tomorrow.",
      kept: "It stays. You decided.",
    },
    undo: "Undo",
  },

  moreTitle: "If you’d like to do more",
  /** Not "help": that word is kept for /help. */
  helpNow: {
    title: "Right now",
    items: {
      tempted: { title: "Something is tempting me", detail: "Take a Pause before you decide" },
      sort: { title: "I want to sort a small area", detail: "One spot, a few minutes" },
      stuck: { title: "I’m stuck on one thing", detail: "Find a thought that helps" },
    } satisfies Record<(typeof HELP_NOW)[number]["kind"], { title: string; detail: string }>,
  },
  /** When somebody has come by and hasn't been heard yet. Each is like "the robin". */
  visitors([first = "", second, ...others]: readonly string[]) {
    const who = others.length ? `${first} and others` : second ? `${first} and ${second}` : first;
    return `${who.charAt(0).toUpperCase()}${who.slice(1)} came by the clearing`;
  },
  /** At the top of the page, beside the date. */
  help: "Help",
  links: { tools: "All tools", settings: "Settings" },

  /**
   * About one room, a week or more after any other question here. The title is `rate.ask` with the
   * room's name, and yes is `room.rate`, both from rooms/.
   */
  room: { body: "One tap. It shows how a room changes over time.", no: "Not now" },

  /** After a yes that changed the roadmap. */
  seeRoadmap: "See your roadmap",

  /** The one gentle suggestion about the roadmap. `habit` is the habit's title. */
  suggestion(reason: RoadmapSuggestion["reason"], habit: string) {
    const why: Record<RoadmapSuggestion["reason"], string> = {
      wayNotClear: "Something on your safety list still needs a look.",
      cameIn: "Your look-backs show things coming in on several days lately.",
      noSpot: "A few times lately, there wasn’t a spot for something new.",
      hardToDecide: "Your last two sorts felt hard. Smaller spots, more often, may feel easier.",
    };
    return {
      title: "Would you like to change your roadmap?",
      detail: `${why[reason]} You could put this first: ${habit}.`,
      yes: "Put it first",
      no: "Leave it as it is",
      done: `Done. First on your roadmap: ${habit}.`,
    };
  },
};
