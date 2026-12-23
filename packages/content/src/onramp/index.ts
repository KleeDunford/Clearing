/**
 * Words for the first run (`/welcome`), for the short questions of the second and third day
 * (`/welcome?ask=habits` and `?ask=home`), and for the roadmap (`/roadmap`).
 */
import type {
  FirstTry,
  HabitKey,
  HomeQuestion,
  HowOften,
  RoadmapReason,
  RoadmapStep,
  Route,
  SafetyAnswer,
  StickingPoint,
} from "@clearing/core";

interface Choice {
  label: string;
  detail?: string;
}

const safetyAnswers: Record<SafetyAnswer, string> = {
  ok: "Yes",
  problem: "No",
  unsure: "Not sure",
  /** Offered for the items in core's `MAY_BE_MISSING`. */
  na: "I don’t have one",
};
/** The first evening's question. It comes again on the third day for someone who left before it. */
const wayOut = "Can you walk from your bed to a door, and out, without stepping over things?";
const inDanger = "In danger now? Open Help";

export const onramp = {
  stop: {
    title: "Stop for now?",
    body: "What you’ve said is kept. Clearing opens on Today from now on, and you can finish this from there.",
    stop: "Stop for now",
    stay: "Keep going",
  },

  who: {
    name: "Clearing",
    title: "Hello. Who is this for?",
    body: "For anyone who finds it hard to let things go and wants more room to live.",
    me: "For me",
    supporter: "For someone I care about",
    /** Straight to a quick Pause. The rest of this can wait. */
    tempted: "Something is tempting me right now",
    /** A quiet link, for a new phone or an erased one. */
    backup: "I have a backup file",
  },

  about: {
    me: {
      title: "What Clearing is",
      /** What comes next. */
      lede: "About five minutes to begin. You can skip any of it.",
      points: [
        {
          title: "It’s self-help",
          text: "Short lessons and a little practice each day. It isn’t treatment, and it doesn’t replace a doctor or a therapist.",
        },
        {
          title: "You decide, always",
          text: "You can keep anything, skip anything and stop at any time. Nobody will tell you to throw something away.",
        },
        {
          title: "Your notes stay with you",
          text: "They’re kept on this phone or computer. They go nowhere unless you back them up or share them yourself.",
        },
      ],
      button: "Continue",
    },
    supporter: {
      title: "How this can help",
      lede: "",
      points: [
        {
          title: "Four short lessons for you",
          text: "What tends to help, what tends to make things harder, and what to say. It’s self-help, not treatment.",
        },
        {
          title: "Their things stay their choice",
          text: "Nothing here asks you to sort, move or throw away what belongs to someone else.",
        },
        {
          title: "Your notes stay with you",
          text: "They’re kept on this phone or computer. Clearing never sends them to the person you care about.",
        },
      ],
      button: "Start the first lesson",
    },
    /** Straight to Today, from the page that says how long this takes. */
    skipAll: "Skip all of this",
    /** For danger, never for a hard choice about a thing. */
    help: "In danger, or in a crisis? Open Help",
  },

  tryThing: {
    title: "Try one small thing",
    body: "Pick one thing within reach. Something easy, like a receipt or an empty box. It takes about two minutes.",
    thing: {
      label: "What is it? You can leave this empty.",
      placeholder: "Such as an old receipt",
    },
    /** Saved as the thing's name when they leave the box blank. */
    unnamed: "One small thing",
    button: "I’ve picked one",
  },
  discomfort: { low: "not at all", high: "the most I can imagine" },
  tryGuess: {
    title: "How uncomfortable do you think it will be to decide about it?",
    needs: "Tap the glass, or skip this",
  },
  tryDecide: {
    title: "Now you decide",
    body: "Hold it for a moment. Every answer is fine.",
    options: {
      keep: "Keep it",
      letGo: "Let it go",
      maybe: "Not sure yet",
    } satisfies Record<NonNullable<FirstTry["decision"]>, string>,
    needs: "Pick one, or skip this",
    /** Over the second glass, once they have decided. */
    question: "How uncomfortable do you feel now?",
  },
  tryResult: {
    /** Under the two glasses, with the number below each. */
    guess: "Your guess",
    end: "How it felt",
    easier: (guess: number, end: number) => ({
      title: "Easier than you guessed",
      text: `You guessed ${guess}. It ended at ${end}. When something feels hard later on, you can think back to this.`,
    }),
    same: (guess: number, _end: number) => ({
      title: "About what you expected",
      text: `You guessed ${guess}, and that’s how it felt. You knew what was coming, and you decided.`,
    }),
    harder: (guess: number, end: number) => ({
      title: "Harder than you guessed",
      text: `You guessed ${guess}. It ended at ${end}. That’s good to know, and it’s why we start small. You decided.`,
    }),
    note: "That was your first practice: guess, decide, notice how it felt.",
  },

  hope: {
    title: "What would you do with a clear room?",
    body: "Pick one, or write your own.",
    /** Saved as they are, so they read well wherever the app shows them again. */
    options: [
      "Have someone over for coffee",
      "Cook a real meal",
      "Sleep well in my own bed",
      "Get back to a hobby I miss",
      "Let a repair person in",
      "Feel calm when I come home",
    ],
    own: { label: "In your own words", placeholder: "Such as having my sister to stay" },
    needs: "Pick one, or skip this",
  },

  room: {
    title: "Which room matters most to you?",
    body: "One is enough for now. You can add more later.",
    name: { label: "What do you call it?", placeholder: "Such as the back room" },
    needs: "Pick a room, or skip this",
  },

  safety: {
    title: wayOut,
    body: "A clear way out comes before anything else.",
    answers: safetyAnswers,
    needs: "Pick an answer, or skip this",
    /** After a "no". Today then starts with that. */
    note: "Thank you for saying so. Clearing will start with that, one small step at a time.",
    help: inDanger,
  },

  /** The six questions of the second day. */
  habits: {
    /** Over each question. */
    over: "What gets in the way?",
    help: "Six short questions. There’s no score. Your answers decide what comes first.",
    questions: {
      incoming: "Do things keep coming in?",
      deciding: "Is it hard to decide what to do with a thing?",
      noPlace: "Are there things you keep that have no place of their own?",
      gettingAround: "Is it hard to get around at home?",
      thread: "Do you start in one spot, then end up in another?",
      unaware: "Do things pile up before you notice?",
    } satisfies Record<StickingPoint, string>,
    answers: {
      often: "Often",
      sometimes: "Sometimes",
      rarely: "Not really",
    } satisfies Record<HowOften, string>,
  },

  /** The questions of the third day: how things come in, and the rest about safety. */
  home: {
    over: "About your home",
    help: "A few short questions. The ones about safety decide what comes first.",
    questions: {
      comesIn: "How do things usually come in?",
      paths: wayOut,
      exits: "Can you get out through every outside door?",
      stove: "Is the stove clear of anything that could burn?",
      heaters: "Is there open space around every heater?",
      alarms: "Do you have a smoke alarm that works?",
    } satisfies Record<HomeQuestion, string>,
    comesIn: {
      help: "Pick as many as fit. Free things count as much as bought ones.",
      options: {
        bought: { label: "I buy them", detail: "Stores, online, thrift shops, yard sales" },
        free: { label: "They’re free", detail: "Giveaways, samples, free tables" },
        gift: { label: "People give them to me", detail: "Presents, things passed down" },
        found: { label: "I find them", detail: "On the curb, on a walk" },
      } satisfies Record<Route, Choice>,
    },
    answers: safetyAnswers,
    note: "Thank you for saying so. Keeping the way clear comes first on your roadmap now.",
    dangerHelp: inDanger,
  },
  /** In place of Continue being ready, on every one of those questions. */
  needs: "Pick an answer, or skip this",

  roadmap: {
    title: "Your roadmap",
    body: "Five habits, one at a time. This is the one to start with.",
    /** When it is opened again later. `building` is false once all five have become habits. */
    again: (building: boolean) =>
      building
        ? "Five habits, one at a time. The first one is the one you’re on now."
        : "Five habits, and all of them feel settled. Come back to any of them when you like.",
    /** The habit they are on, or any other: theirs to say, and to take back. */
    settle: "This one feels settled",
    /** Under a habit that is. */
    settled: "You said this one feels settled.",
    unsettle: "Work on this one again",
    /** Said once, in place of the button that was tapped. */
    said: {
      settled: "Good. You can always come back to it.",
      next: (habit: string) => `Next: ${habit}.`,
      again: "It’s back on your list.",
    },
    undo: "Undo",
    laterTitle: "Later, when you’re ready",
    reasons: {
      incoming: "You said things keep coming in.",
      deciding: "You said it’s hard to decide.",
      noPlace: "You said some things have no place of their own.",
      gettingAround: "You said it’s hard to get around at home.",
      thread: "You said you start in one spot and end up in another.",
      unaware: "You said things pile up before you notice.",
      safetyAnswer: "You said something at home may not be safe right now.",
    } satisfies Record<Exclude<RoadmapReason, "next">, string>,
    /** The line under a habit. The look-back starts tonight for everyone, wherever it sits. */
    why({ habit, reason }: RoadmapStep, first = false): string {
      const said = reason === "next" ? "" : onramp.roadmap.reasons[reason];
      if (first) return said || "This is a good place for anyone to start.";
      if (habit === "reflect") return `${said} This one starts tonight too.`.trim();
      return said || "This one can wait its turn.";
    },
    habits: {
      reflect: {
        title: "Look back each evening",
        what: "Two minutes to write down what came in, what went out and how the day was.",
        tonight: "Tonight, open Clearing before bed and write about today. One line is plenty.",
      },
      pause: {
        title: "Pause before bringing something in",
        what: "A few questions to ask before you buy, take or accept something. You can still take it.",
        tonight:
          "Tonight, write down anything that came in today. Noticing is where pausing starts.",
      },
      sort: {
        title: "Practice letting go",
        what: "A few minutes in one small area. You choose what stays, and you notice how it feels.",
        tonight:
          "Tonight, think of one small spot, like a drawer or a bag, and write it down. There’s nothing to sort yet.",
      },
      place: {
        title: "Give what stays a home",
        what: "Everything you keep gets a spot of its own, so you can find it and use the room.",
        tonight: "Tonight, pick one thing you use every day and decide where it lives.",
      },
      safe: {
        title: "Keep the way clear",
        what: "Doors, paths, the stove and heaters come first. Safer is progress, even if nothing leaves.",
        tonight:
          "Tonight, make a start on the path from your bed to the door. Move small things to one side. Nothing has to go.",
      },
    } satisfies Record<HabitKey, { title: string; what: string; tonight: string }>,
    reorder: {
      open: "Change the order",
      done: "Done",
      up: (habit: string) => `Move up: ${habit}`,
      down: (habit: string) => `Move down: ${habit}`,
      /** Read aloud after a move. */
      moved: (habit: string, at: number, of: number) => `${habit}, now ${at} of ${of}`,
    },
    button: "This looks right",
  },
};
