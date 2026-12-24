/**
 * Words for the Today screen. Lists of lines change by date: pick one with `lineFor` from core.
 */
import { formatDate } from "@clearing/core";
import type {
  DateKey,
  DayPart,
  DidForHome,
  EndedUp,
  HELP_NOW,
  LeavingPlan,
  RoadmapSuggestion,
  SafetyStepNow,
  TodayAction,
} from "@clearing/core";
import { checkInWords } from "../check-in";
import { learnWords } from "../learn";
import { maybeWords, neededLabels } from "../maybe";
import { patternWords } from "../patterns";
import { noNameAt, pauseWords, priceLabel, waitingWords } from "../pause";
import { letterWords, safetyWords } from "../safety";
import { lastDayLine, leavingWords, placeName, startedWords } from "../sort";

type Lines = [string, ...string[]];
interface ActionWords {
  /** A few words over the title, on the card. */
  label?: string;
  title: string;
  detail: string;
  /** What a card says that has no room for `detail`. Left out, it says nothing then. */
  stays?: string;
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
  /** Which day it is, for what goes out on it. */
  on?: DateKey;
}

/** "Clear the path. Boxes can stay closed." is "Clear the path." where there is one line for it. */
export const inShort = (step: string) => step.split(/(?<=\.)\s/)[0] ?? step;
const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

export const today = {
  hello: {
    morning: ["Good morning", "Hello"],
    midday: ["Hello", "Hello there"],
    afternoon: ["Good afternoon", "Hello"],
    evening: ["Good evening", "Hello"],
    night: ["Hello", "Hello there"],
  } satisfies Record<DayPart, Lines>,

  /** Beside the date after midnight: their day ends when they sleep, not at twelve. */
  still: (date: DateKey) => `Still ${formatDate(date, { weekday: "long" })} night`,

  /** Under the greeting. On any other day the page says enough. */
  line: {
    /** After some days away, when nothing is due. */
    again: "Everything is where you left it.",
    /** After a sort that was hard, or too much, while the day isn't written. */
    hard: "You don’t have to do anything else today.",
  },

  action(
    action: TodayAction,
    { lesson = "", minutes = 5, about = "", step, on = "" }: About = {},
  ): ActionWords {
    switch (action.kind) {
      case "welcome":
        return {
          title: "Find where to start",
          detail: action.started
            ? "Your answers are kept."
            : "A few short questions. You can skip any of them.",
          button: action.started ? "Continue" : "Begin",
        };
      case "safety": {
        const { item, state } = action;
        const title = safetyWords.items[item].name;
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
        if (action.soFar)
          return { title: today.soFar.title, detail: "", button: "Look back on today" };
        return action.started
          ? {
              title: "You started looking back on today",
              detail: "What you wrote is here.",
              button: "Continue",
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
              button: "Continue",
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
          button: "Continue",
        };
      }
      case "waiting": {
        const { item, place, seenOn, price, note } = action;
        // What stopped them that day is worth more than anything the app could say.
        // One without a name goes by where it was, and on which day.
        const where = `${noNameAt(place ?? null)}${seenOn ? ` on ${formatDate(seenOn)}` : ""}.`;
        const known = [
          item ? "" : where,
          price ? `It was ${priceLabel(price)}.` : "",
          waitingWords.inTheWay(action),
        ];
        return {
          title: item ? `Do you still want “${item}”?` : waitingWords.ask,
          // Their own note stands over it.
          detail: known.filter(Boolean).join(" ") || (note ? "" : "You gave it time."),
          button: "",
        };
      }
      case "maybe":
        return {
          ...maybeWords.ask(action.item ?? ""),
          button: "",
        };
      case "goingOut":
        return { ...leavingWords.goingOut(action.it, on), button: "" };
      // On the day itself: what they wrote about it, in their words, and the list to hold out.
      case "visit":
        return {
          title: letterWords.day(action.from, on, on),
          detail: action.about,
          button: letterWords.show,
        };
      case "letterBack":
        return {
          title: letterWords.went.back(action.from),
          detail: letterWords.newDay,
          button: letterWords.newDay,
        };
      case "quietLetter": {
        const { quiet, newDay } = letterWords;
        const said = {
          today: [quiet.day(action.day, action.day), quiet.see],
          went: [quiet.went(action.day), quiet.say],
          back: [quiet.back, newDay],
        } as const;
        const [title, button] = said[action.say];
        return { title, detail: "", button };
      }
      case "letterWent":
        return { title: letterWords.went.title(action.from, action.day), detail: "", button: "" };
      case "letGo": {
        const { from, what, item, plan = { way: action.way } } = action;
        const it = { from, what: what ?? "", name: item ?? "", plan };
        return { ...leavingWords.ask(it, on), button: "" };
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
        // The letter has no step left, and no step waits in a room.
        if (action.toPick)
          return {
            title: action.room ? `A small step in “${action.room}”` : "A small step in one room",
            detail: `${letterWords.step.done} This could be next.`,
            button: action.route === "/rooms" ? letterWords.rooms.openAll : letterWords.rooms.open,
          };
        return {
          title: action.step ?? "The next step in your room",
          detail: action.room ? `A step you chose for “${action.room}”.` : "A step you chose.",
          button: letterWords.rooms.open,
        };
      case "pattern":
        return {
          title: patternWords.worth.says(action.show),
          detail: "From your notes",
          button: "",
        };
      case "checkIn":
        return {
          title: checkInWords.title,
          detail: "Five short questions",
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
          ? { title: "Done for today", detail: "", button: "" }
          : {
              title: "The rest of the day is yours",
              detail: action.until === "evening" ? "Your look-back will be here tonight." : "",
              button: "",
            };
    }
  },

  /**
   * For somebody with a letter, in the evening: what they did today, each with a tick, and what comes
   * next. The steps are in the words they saw on them.
   */
  soFar: {
    title: "What you did today",
    did(did: DidForHome): string {
      switch (did.kind) {
        case "step":
          return inShort(did.step);
        case "right":
          return safetyWords.items[did.item].right;
        case "letter":
          return letterWords.steps({ from: did.from, day: null })[did.step].do;
        case "sort":
          return did.area ? `Sort a small area: ${did.area}.` : "Sort a small area.";
        case "room":
          return did.step ? inShort(did.step) : "A small step in a room.";
      }
    },
    next: "Next",
  },

  /** The answers to "How did it go?", the day after an inspection. */
  letterWent: {
    skip: letterWords.went.skip,
    said: {
      passed: "Good. The letter is settled.",
      back: letterWords.went.said.back,
      else: letterWords.went.elseOnToday,
      skipped: "That’s fine.",
    },
  },

  /** What tempts them most, once it is open: the rule that fits, and the way to all of it. */
  pattern: {
    fits: (rule: string) => `A rule that fits: “${rule}”`,
    save: pauseWords.ruleOffer.save,
    said: pauseWords.ruleOffer.said,
    see: "See your patterns",
  },

  /** The answers to "do you still want it?". It is a name on the thing until they say. */
  waiting: {
    left: waitingWords.left,
    took: waitingWords.took,
    /** For a thing in an online store. */
    online: waitingWords.online,
    notToday: waitingWords.notToday,
    another: waitingWords.longer,
    gone: waitingWords.gone,
    said: {
      left: waitingWords.done.left,
      took: waitingWords.done.took,
      gone: waitingWords.done.gone,
      notToday: waitingWords.done.notToday,
    },
  },
  /** The answers to a Maybe box. Either one opens its page, to say what happens to it. */
  maybe: {
    no: neededLabels.no.label,
    yes: neededLabels.yes.label,
    notToday: maybeWords.revisit.notToday,
    pick: "Which day?",
    said: maybeWords.revisit.putOff,
    moved: (day: DateKey, now: DateKey) => `${maybeWords.opensOn(day, now)}.`,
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
    notToday: safetyWords.item.notToday,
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
    notToday: "Not today",
    skip: "Don’t ask about this",
    said: {
      hasPlace: "Good to know. A thing with a place is easier to find, and to use.",
      notYet: "That’s all right. When you feel like it, pick the spot first and make room there.",
      leftAgain: "So it came, and it went.",
      sendingBack:
        "Clearing asks in a week if it’s gone. The day is under What’s waiting, and you can change it there.",
      notHere: "That’s fine. Clearing asks again in a week.",
      notToday: "That’s fine. It will be here tomorrow.",
      skipped: "Clearing won’t ask about it again.",
    } satisfies Record<EndedUp | "notHere" | "notToday" | "skipped", string>,
    /** In place of "Clearing asks in a week", once they have said the last day it can go back. */
    goesBack: (plan: LeavingPlan, on: DateKey, many: boolean) =>
      `${lastDayLine(plan, on, many)} You’ll find it under What’s waiting.`,
  },

  /** The rest of a welcome they stopped, and the short questions of the second and third day. */
  questions: {
    setup: {
      title: "The first questions",
      detail: "A few minutes. You can skip any of them.",
      button: "Continue",
    },
    habits: {
      title: "What gets in the way?",
      detail: "Six short questions, to pick a good place to start.",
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
      backup: "Put away. It’s in Settings, under “Keep a copy”.",
    },
  },
  /** After a no to a gentle question. */
  noted: "That’s fine.",
  undo: waitingWords.undo,

  /** Over the quieter rows. */
  moreTitle: "Also here",
  /** The last row, when two or more wait for an answer and don't fit. It opens them in place. */
  waitingMore: (count: number) => `${count} more are waiting`,
  /** Not "help": that word is kept for /help. */
  helpNow: {
    title: "Right now",
    items: {
      /** After a hard day, and for some days. */
      talk: "I’d like to talk to someone",
      tempted: "Something is tempting me",
      sort: "Sort a small area",
      stuck: "I’m stuck on one thing",
    } satisfies Record<(typeof HELP_NOW)[number]["kind"], string>,
  },
  /** When somebody has come by and hasn't been heard yet. Each is like "the robin". */
  visitors([first = "", second, ...others]: readonly string[]) {
    const who = others.length ? `${first} and others` : second ? `${first} and ${second}` : first;
    return `${who.charAt(0).toUpperCase()}${who.slice(1)} came by`;
  },
  /** At the top of the page, beside the date. */
  help: "Help",
  links: { tools: "All tools", settings: "Settings" },

  /**
   * About one room, a week or more after any other question here. The title is `rate.ask` with the
   * room's name, and one tap on one of the `rate.levels` is the answer, both from rooms/.
   */
  room: {
    body: "One tap. It shows how a room changes over time.",
    no: "Not today",
    said: "Saved.",
  },

  /** After a yes that changed the order of the habits. */
  seeRoadmap: "See your five habits",

  /** Asked once, on a phone, after a first look-back. A yes opens Settings, where the time is picked. */
  reminder: {
    title: "Would an evening reminder help?",
    body: "One short message, at the time you pick. You can turn it off whenever you like.",
    yes: "Pick a time",
    no: "No, thank you",
  },

  /** The one gentle suggestion about the five habits. `habit` is the habit's title. */
  suggestion(reason: RoadmapSuggestion["reason"] | "again", habit: string) {
    const why: Record<typeof reason, string> = {
      again: "You called it settled. In your last check it got harder.",
      cameIn: "Your look-backs show things coming in on several days lately.",
      noSpot: "A few times lately, there wasn’t a spot for something new.",
      hardToDecide: "Your last two sorts felt hard. Smaller spots, more often, may feel easier.",
    };
    return {
      title: `Put “${habit}” first${reason === "again" ? " again" : ""} on your five habits?`,
      detail: why[reason],
      yes: "Put it first",
      no: "Leave it as it is",
      done: `“${habit}” comes first now.`,
    };
  },
};
