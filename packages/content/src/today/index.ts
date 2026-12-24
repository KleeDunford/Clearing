/**
 * Words for the Today screen. Lists of lines change by date: pick one with `lineFor` from core.
 */
import { formatDate } from "@clearing/core";
import type {
  DayPart,
  EndedUp,
  HELP_NOW,
  RoadmapSuggestion,
  SafetyItem,
  TodayAction,
  TodayMood,
  WayOut,
} from "@clearing/core";
import { learnWords } from "../learn";
import { seenAt, waitingWords } from "../pause";
import { pileWords, placeName, startedWords, wayPhrase } from "../sort";

type Lines = [string, ...string[]];
interface ActionWords {
  /** A few words over the title, on the card. */
  label?: string;
  title: string;
  detail: string;
  /** Empty when there is nothing to press: rest is not a task. */
  button: string;
}
/** What the screen knows of a thing to do and this file doesn't. */
interface About {
  /** The title of the course day a "lesson" action opens, and how long it takes. */
  lesson?: string;
  minutes?: number;
  /** What that lesson is about, for when there is no more to say about why it is this one. */
  about?: string;
  /** The next small step for something unsafe. */
  step?: string | null;
  /** The sentence for a "pattern", from patterns/. */
  shows?: string;
}

/** For a pile nobody named. */
const wayOut: Record<WayOut, string> = {
  donate: "It was going to be donated.",
  giveTo: "It was going to someone else.",
  putOut: "It was going out for free, online or with a sign.",
  recycle: "It was going in the recycling.",
  bin: "It was going in the trash.",
  sell: "It was going to be sold.",
  return: "It was going back.",
};

/** What each one is working toward, and never what is wrong. The urgent ones are in core's `URGENT`. */
const safeWay: Partial<Record<SafetyItem, string>> = {
  exits: "A door that opens all the way",
  paths: "A clear path to the door",
  stairs: "Clear stairs",
  stove: "Nothing near the stove that burns",
  heaters: "Open space around the heat",
  alarms: "A smoke alarm that works",
};

export const today = {
  hello: {
    morning: ["Good morning", "Hello", "Good to see you", "Hello again"],
    midday: ["Hello", "Hello there", "Good to see you", "Hello again"],
    afternoon: ["Good afternoon", "Hello", "Good to see you", "Hello again"],
    evening: ["Good evening", "Hello", "Good to see you", "Hello again"],
    night: ["Hello", "Hello there", "Good to see you"],
  } satisfies Record<DayPart, Lines>,

  line: {
    first: ["One thing today. The rest can wait.", "Start here. There’s no hurry."],
    day: [
      "One small thing is plenty for today.",
      "Here’s one thing you could do today.",
      "A little practice is enough. So is a rest.",
      "Small is the right size.",
      "Ten minutes is a good amount.",
      "You can stop at any point and it still counts.",
      "Pick this, or something else, or nothing.",
      "Slow is fine.",
    ],
    evening: [
      "Two minutes, then the day is done.",
      "Whatever today was like, it belongs here.",
      "Time to put the day down.",
      "Hard day or easy day, it all counts the same.",
      "One line is plenty.",
      "You don’t have to get it right. You’re the one who reads it.",
      "What do you want to remember about today?",
      "A quiet day takes one tap.",
    ],
    again: [
      "Start anywhere you like.",
      "Everything is where you left it.",
      "One small thing is enough to begin with.",
      "There’s nothing to catch up on.",
    ],
    quiet: [
      "All quiet for now.",
      "The rest of the day is yours.",
      "No hurry about anything.",
      "Nothing is waiting on you here.",
      "A good day for a cup of tea.",
    ],
    done: [
      "You looked at your day. Now it can rest.",
      "That’s plenty. Put your feet up.",
      "Your day has a place now, and you can leave it there.",
      "You did what you came to do.",
      "The day is written down. You don’t have to carry it.",
      "Tomorrow can wait until tomorrow.",
    ],
    hard: [
      "That was a lot. You can put it down now.",
      "Hard days end too. Nothing more is asked of you.",
      "Be as kind to yourself as you’d be to a friend.",
      "You don’t have to fix anything now.",
      "Eat something warm if you can. The rest can wait.",
    ],
  } satisfies Record<TodayMood, Lines>,

  action(
    action: TodayAction,
    { lesson = "", minutes = 5, about = "", step, shows = "" }: About = {},
  ): ActionWords {
    switch (action.kind) {
      case "welcome":
        return {
          title: "Find where to start",
          detail: action.started
            ? "Your answers are kept. Pick up where you stopped."
            : "A few short questions. You can skip any of them.",
          button: action.started ? "Keep going" : "Begin",
        };
      case "safety":
        return {
          label: today.safety.first,
          title: safeWay[action.item] ?? "One safe thing",
          detail: step || "You’ve done the first steps. Is it all right now?",
          button: "How to do this safely",
        };
      case "lesson":
        return {
          label: learnWords.now.open(minutes),
          title: lesson || "Your next lesson",
          detail: action.started
            ? "You’re part of the way through. Pick up where you stopped."
            : learnWords.why(action.reason) || about,
          button: action.started ? learnWords.resume : learnWords.start,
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
      case "place": {
        const name = placeName({ area: action.area ?? "" }, action.room ?? "");
        return {
          title: name ? `You started sorting “${name}”` : "You started sorting",
          detail: startedWords.soFar(action),
          button: "Go on",
        };
      }
      case "waiting":
        return {
          title:
            action.count > 1
              ? "Some things you were waiting on"
              : action.item
                ? `Still thinking about it: ${action.item}`
                : action.place
                  ? `Still thinking about it: something ${seenAt[action.place]}`
                  : "Something you were waiting on",
          // What stopped them that day is worth more than anything the app could say.
          detail: action.noSpot
            ? waitingWords.noSpot
            : "You gave yourself time. Now you can decide, or wait longer.",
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
      case "letGo": {
        // One thing that makes room for another. Nobody asked which way it goes.
        if (!action.way)
          return {
            title: action.what ? `Has “${action.what}” left?` : "Has it left?",
            detail: "It was going to make room for something you took home.",
            button: today.letGo.left,
          };
        const box = action.from === "maybeBox";
        const which = box
          ? action.item
          : (action.what ?? (action.item && pileWords.some(action.item)));
        return {
          title: box ? "Has your Maybe box left?" : "Has your let-go pile left?",
          detail: which ? `${which}, ${wayPhrase[action.way]}.` : wayOut[action.way],
          button: today.letGo.left,
        };
      }
      case "endedUp":
        return {
          title: action.item ? `Where did “${action.item}” end up?` : "Where did it end up?",
          detail: "There was no empty spot for it when it came home.",
          button: today.endedUp.answers.hasPlace,
        };
      case "questions":
        return today.questions[action.which];
      case "roomStep":
        return {
          title: action.step ?? "The next step in your room",
          detail: `${action.room ? `A step you chose for “${action.room}”. ` : ""}Ten minutes is plenty.`,
          button: "Open the room",
        };
      case "pattern":
        return { title: "Something in your notes", detail: shows, button: "See your patterns" };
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

  /** The answers to "has it left?", by core's `answerLeaving`. */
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
  },

  /** The answers to a safety step, in place. There is always one that puts it off. */
  safety: {
    /** Over the title of the card. */
    first: "Safe comes first",
    /** The step is done, and the next one takes its place. */
    did: "This is done",
    /** Once every first step is done. */
    fixed: "It’s all right now",
    later: "Not today",
    how: "How to do this safely",
    said: {
      did: "Good. That’s safer than it was.",
      fixed: "Good. Your home is safer than it was.",
      later: "That’s fine. It will be here tomorrow.",
    },
  },

  /** The answers to "where did it end up?", by core's `sayWhereItIs`. */
  endedUp: {
    answers: {
      hasPlace: "It has a place now",
      notYet: "Not yet",
      leftAgain: "It left again",
    } satisfies Record<EndedUp, string>,
    skip: "Don’t ask about this",
    said: {
      hasPlace: "Good to know. A thing with a place is easier to find, and to use.",
      notYet: "That’s all right. When you feel like it, pick the spot first and make room there.",
      leftAgain: "So it came, and it went. It was up to you both times.",
      skipped: "Clearing won’t ask about it again.",
    } satisfies Record<EndedUp | "skipped", string>,
  },

  /** The rest of a welcome they stopped, and the short questions of the second and third day. */
  questions: {
    setup: {
      title: "Finish the first questions",
      detail: "A room, a hope and a way out. You can skip any of them.",
      button: "Keep going",
    },
    habits: {
      title: "What gets in the way?",
      detail: "Six short questions. They decide what comes first.",
      button: "Answer them",
    },
    home: {
      title: "A few questions about your home",
      detail: "How things come in, and what’s safe.",
      button: "Answer them",
    },
  },
  /** Beside any of those, and for good. `what` is its title. */
  putAway: (what: string) => `Don’t ask again: ${what}`,
  putAwaySaid: "Clearing won’t ask that again.",
  undo: "Undo",

  /** Over the quieter rows. */
  moreTitle: "Also here",
  /** Not "help": that word is kept for /help. */
  helpNow: {
    title: "Right now",
    items: {
      tempted: { title: "Something is tempting me", detail: "Take a Pause before you decide" },
      sort: { title: "I want to sort a small area", detail: "One spot, a few minutes" },
      stuck: { title: "I’m stuck on one thing", detail: "Find a thought that helps" },
      /** On a hard day, in place of the two above it. */
      talk: { title: "I’d like to talk to someone", detail: "People who answer day and night" },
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

  /** Asked once, on a phone, after a first look-back. A yes opens Settings, where the time is picked. */
  reminder: {
    title: "Would an evening reminder help?",
    body: "One short message, at the time you pick. You can turn it off whenever you like.",
    yes: "Pick a time",
    no: "No, thank you",
  },

  /** The one gentle suggestion about the roadmap. `habit` is the habit's title. */
  suggestion(reason: RoadmapSuggestion["reason"], habit: string) {
    const why: Record<RoadmapSuggestion["reason"], string> = {
      cameIn: "Your look-backs show things coming in on several days lately.",
      noSpot: "A few times lately, there wasn’t a spot for something new.",
      hardToDecide: "Your last two sorts felt hard. Smaller spots, more often, may feel easier.",
    };
    return {
      title: `Put this first? ${habit}`,
      detail: why[reason],
      yes: "Put it first",
      no: "Leave it as it is",
      done: `Done. First on your roadmap: ${habit}.`,
    };
  },
};
