/**
 * Words for the Today screen. Lists of lines change by date: pick one with `lineFor` from core.
 */
import { formatDate } from "@clearing/core";
import type {
  DateKey,
  DayPart,
  EndedUp,
  HELP_NOW,
  RoadmapSuggestion,
  SafetyItem,
  SafetyStepNow,
  TodayAction,
  TodayMood,
  WayOut,
} from "@clearing/core";
import { learnWords } from "../learn";
import { noNameAt, priceLabel, waitingWords } from "../pause";
import { letterWords, safetyWords } from "../safety";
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
  /** The next small step for something unsafe, and where it is among the others. */
  step?: SafetyStepNow | null;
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
const safeWay: Record<SafetyItem, string> = {
  exits: "A door that opens all the way",
  paths: "A clear path to the door",
  stairs: "Clear stairs",
  stove: "Nothing near the stove that burns",
  heaters: "Open space around the heat",
  alarms: "A smoke alarm that works",
  outlets: "Outlets and cords that are safe",
  water: "Water that runs, and no leaks",
  bathroom: "A bathroom you can use",
  bed: "A bed to sleep in",
  housing: letterWords.name,
};

/** "Clear the path. Boxes can stay closed." is "Clear the path." where there is one line for it. */
export const inShort = (step: string) => step.split(/(?<=\.)\s/)[0] ?? step;
const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

export const today = {
  hello: {
    morning: ["Good morning", "Hello", "Good to see you", "Hello again"],
    midday: ["Hello", "Hello there", "Good to see you", "Hello again"],
    afternoon: ["Good afternoon", "Hello", "Good to see you", "Hello again"],
    evening: ["Good evening", "Hello", "Good to see you", "Hello again"],
    night: ["Hello", "Hello there", "Good to see you"],
  } satisfies Record<DayPart, Lines>,

  /** Beside the date after midnight: their day ends when they sleep, not at twelve. */
  still: (date: DateKey) => `Still ${formatDate(date, { weekday: "long" })} night`,

  /** Under the greeting, on the days that ask for a kind word. On any other the card says enough. */
  line: {
    again: [
      "Start anywhere you like.",
      "Everything is where you left it.",
      "One small thing is enough to begin with.",
      "There’s nothing to catch up on.",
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
  } satisfies Record<Exclude<TodayMood, "day">, Lines>,

  action(
    action: TodayAction,
    { lesson = "", minutes = 5, about = "", step, shows = "" }: About = {},
  ): ActionWords {
    switch (action.kind) {
      case "welcome":
        return {
          title: "Find where to start",
          detail: action.started
            ? "Your answers are kept."
            : "A few short questions. You can skip any of them.",
          button: action.started ? "Keep going" : "Begin",
        };
      case "safety": {
        const { item, state } = action;
        const title = safeWay[item];
        // Something they weren't sure of: its own question, to go and look.
        if (state === "unsure")
          return {
            label: "Worth a look",
            title,
            detail: safetyWords.items[item].question,
            button: today.safety.look,
          };
        const at = step && today.safety.at(step.at, step.of);
        if (item === "housing")
          return {
            label: at ?? undefined,
            title,
            detail: step?.text ?? letterWords.start,
            button: today.safety.letter,
          };
        return {
          label: at ? `Safe comes first. ${at}` : "Safe comes first",
          title,
          detail: step?.text ?? safetyWords.did.ask,
          button: today.safety.how,
        };
      }
      case "lesson":
        return {
          label: learnWords.now.open(minutes),
          title: lesson || "Your next lesson",
          detail: action.started
            ? "You’re part of the way through."
            : learnWords.why(action.reason) || about,
          button: action.started ? learnWords.resume : learnWords.start,
        };
      case "lookBack":
        return action.started
          ? {
              title: "You started looking back on today",
              detail: "What you wrote is here.",
              button: "Keep going",
            }
          : {
              title: "Look back on today",
              detail: "What came in, what went out, how it felt.",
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
              detail: "It’s still open today.",
              button: "Open yesterday",
            };
      case "place": {
        const name = placeName({ area: action.area ?? "" }, action.room ?? "");
        const doing = action.running ? "You’re sorting" : "You started sorting";
        return {
          title: name ? `${doing} “${name}”` : doing,
          detail: startedWords.soFar(action),
          button: "Go on",
        };
      }
      case "waiting": {
        const { item, place, noSpot, seenOn, price } = action;
        // What stopped them that day is worth more than anything the app could say.
        // One without a name goes by where it was, and on which day.
        const where = `${noNameAt(place ?? null)}${seenOn ? ` on ${formatDate(seenOn)}` : ""}.`;
        const known = [
          item ? "" : where,
          price ? `It was ${priceLabel(price)}.` : "",
          noSpot ? waitingWords.noSpot : "",
        ];
        return {
          title: item ? `Do you still want “${item}”?` : waitingWords.ask,
          detail: known.filter(Boolean).join(" ") || "You gave it time.",
          button: "",
        };
      }
      case "maybe":
        return {
          label: action.item ? "Your Maybe box" : undefined,
          title: action.item
            ? `Did you need anything from “${action.item}”?`
            : "Did you need anything from your Maybe box?",
          detail: "Answer before you open it.",
          button: "",
        };
      case "letGo": {
        // One thing that makes room for another. Nobody asked which way it goes.
        if (!action.way)
          return {
            title: action.what ? `Has “${action.what}” left?` : "Has it left?",
            detail: "It was going to make room for something you took home.",
            button: "",
          };
        // A thing they took home, and are sending back.
        if (action.from === "pause")
          return {
            title: action.what ? `Is “${action.what}” gone?` : "Is it gone?",
            detail: wayOut[action.way],
            button: "",
          };
        const box = action.from === "maybeBox";
        const which = box
          ? action.item
          : (action.what ?? (action.item && pileWords.some(action.item)));
        return {
          title: box ? "Has your Maybe box left?" : "Has your let-go pile left?",
          detail: which ? `${which}, ${wayPhrase[action.way]}.` : wayOut[action.way],
          button: "",
        };
      }
      case "endedUp":
        return {
          title: action.item ? `Where did “${action.item}” end up?` : "Where did it end up?",
          detail: "There was no empty spot for it.",
          button: "",
        };
      case "questions":
        return today.questions[action.which];
      case "roomStep":
        return {
          title: action.step ?? "The next step in your room",
          detail: action.room ? `A step you chose for “${action.room}”.` : "A step you chose.",
          button: "Open the room",
        };
      case "pattern":
        return { title: "Something in your notes", detail: shows, button: "See your patterns" };
      case "checkIn":
        return {
          title: "Your monthly check",
          detail: "Five short questions. There’s no score.",
          button: "Start the check",
        };
      case "backup":
        return {
          title: "Keep a copy, so your notes don’t get lost",
          detail: "It takes a minute.",
          button: "Save a copy",
        };
      // Its words come from the question it holds: see `offer`.
      case "offer":
        return { title: "", detail: "", button: "" };
      case "rest":
        return action.until === "tomorrow"
          ? {
              title: "Done for today",
              detail: "Rest counts too.",
              button: "",
            }
          : {
              title: "The rest of the day is yours",
              detail: action.until === "evening" ? "Your look-back will be here tonight." : "",
              button: "",
            };
    }
  },

  /** The answers to "do you still want it?". It is a name on the thing until they say. */
  waiting: {
    left: waitingWords.left,
    took: waitingWords.took,
    /** For a thing in an online store. */
    online: waitingWords.online,
    notToday: "Not today",
    gone: waitingWords.gone,
    said: {
      left: waitingWords.done.left,
      took: waitingWords.done.took,
      gone: waitingWords.done.gone,
      notToday: "That’s fine. It will be here tomorrow.",
    },
  },
  /** The answers to a Maybe box. Either one opens its page, to say what happens to it. */
  maybe: {
    no: "No, nothing",
    yes: "Yes, I did",
    notToday: "Not today",
    said: "That’s fine. It will be here tomorrow.",
  },

  /** The answers to "has it left?", by core's `answerLeaving`. */
  letGo: {
    left: "It has left",
    tomorrow: "Not today",
    kept: "I’ll keep it",
    /** Said once in place of the question, with a way back. */
    said: {
      left: "Written down: it has left.",
      tomorrow: "That’s fine. It will be here tomorrow.",
      kept: "It stays.",
    },
  },

  /** The answers to a safety step, in place. */
  safety: {
    at: (at: number, of: number) => `Step ${at} of ${of}`,
    /** The step is done, and the next one takes its place. */
    did: safetyWords.did.label,
    /** Once every step is done: `safetyWords.did.ask` is the question, and these are its answers. */
    fixed: safetyWords.did.yes,
    notQuite: safetyWords.did.notQuite,
    how: "How to do this safely",
    /** The way to its page, for something they weren't sure of, and for a letter. */
    look: "Take a look",
    letter: "Open the letter",
    said: {
      /** With the step that comes next, which is not on the button they have just pressed. */
      did: (next: string | null) =>
        next
          ? `Good. Next, when you like: ${lower(inShort(next))}`
          : "Good. That was the last step.",
      fixed: "Good. Your home is safer than it was.",
      notQuite: "It stays on your list.",
    },
  },

  /** The answers to "where did it end up?", by core's `sayWhereItIs`. */
  endedUp: {
    answers: {
      hasPlace: "It has a place now",
      notYet: "Not yet",
      leftAgain: "It left again",
      sendingBack: "I’m sending it back",
    } satisfies Record<EndedUp, string>,
    /** For a thing that comes in the mail, by core's `notHereYet`. */
    notHere: "It hasn’t come yet",
    skip: "Don’t ask about this",
    said: {
      hasPlace: "Good to know. A thing with a place is easier to find, and to use.",
      notYet: "That’s all right. When you feel like it, pick the spot first and make room there.",
      leftAgain: "So it came, and it went.",
      sendingBack:
        "Clearing asks in a week if it’s gone. The day is under What’s waiting, and you can change it there.",
      notHere: "That’s fine. Clearing asks again in a week.",
      skipped: "Clearing won’t ask about it again.",
    } satisfies Record<EndedUp | "notHere" | "skipped", string>,
  },

  /** The rest of a welcome they stopped, and the short questions of the second and third day. */
  questions: {
    setup: {
      title: "Finish the first questions",
      detail: "A hope, a room and a way out.",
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
  /** The X beside anything Clearing offers. `what` is its title. */
  putAway: {
    label: (what: string) => `Put this away: ${what}`,
    said: {
      week: "Put away for a week.",
      /** About a question. The others wait as well. */
      questions: "No more questions for a week.",
      safety: "Not today, then. It’s still on your safety list.",
      place: "Put away. It’s still there when you sort.",
      backup: "Put away. It’s under Settings, in Backup.",
    },
  },
  /** After a no to a gentle question. */
  noted: "That’s fine.",
  undo: "Undo",

  /** Over the quieter rows. */
  moreTitle: "Also here",
  /** The last row, when more waits for an answer than fits. It opens them in place. */
  waitingMore: (count: number) => (count === 1 ? "1 more is waiting" : `${count} more are waiting`),
  /** Not "help": that word is kept for /help. */
  helpNow: {
    title: "Right now",
    items: {
      /** After a hard day, and for some days. */
      talk: "I’d like to talk to someone",
      tempted: "Something is tempting me",
      sort: "I want to sort a small area",
      stuck: "I’m stuck on one thing",
    } satisfies Record<(typeof HELP_NOW)[number]["kind"], string>,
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
  room: { body: "One question. It shows how a room changes over time.", no: "Not now" },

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
  suggestion(reason: RoadmapSuggestion["reason"] | "again", habit: string) {
    const why: Record<typeof reason, string> = {
      again: "You called it settled. In your last check it got harder.",
      cameIn: "Your look-backs show things coming in on several days lately.",
      noSpot: "A few times lately, there wasn’t a spot for something new.",
      hardToDecide: "Your last two sorts felt hard. Smaller spots, more often, may feel easier.",
    };
    return {
      title: reason === "again" ? `Put this first again? ${habit}` : `Put this first? ${habit}`,
      detail: why[reason],
      yes: "Put it first",
      no: "Leave it as it is",
      done: `Done. First on your roadmap: ${habit}.`,
    };
  },
};
