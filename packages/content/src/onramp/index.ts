/**
 * Words for the first run (`/welcome`), for the short questions of the second and third day
 * (`/welcome?ask=habits` and `?ask=home`), and for the five habits (`/roadmap`).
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
import { letterWords } from "../safety/letter";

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

export const onramp = {
  stop: {
    title: "Stop for now?",
    body: "What you’ve said is kept. You can finish this from Today.",
    stop: "Stop for now",
    stay: "Continue",
  },

  who: {
    name: "Clearing",
    title: "Hello. Who is this for?",
    body: "For anyone who finds it hard to let things go and wants more room to live.",
    me: "For me",
    supporter: "For someone I care about",
    /** Straight to a quick Pause. The rest of this can wait. */
    tempted: "Something is tempting me",
    /** A quiet link, for a new phone or an erased one. */
    backup: "I have a backup file",
  },

  about: {
    me: {
      title: "What Clearing is",
      points: [
        {
          title: "It’s self-help",
          text: "Short lessons and a little practice. It isn’t treatment.",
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
      points: [
        {
          title: "Four short lessons for you",
          text: "What tends to help, what tends to make things harder, and what to say. It’s self-help, not treatment.",
        },
        {
          title: "Their things are theirs to decide about",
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
  },

  tryThing: {
    title: "Try one small thing",
    /** What it is for comes first. */
    body: "Two minutes, to see how deciding feels. Pick something easy within reach, like a receipt or an empty box.",
    question: "How uncomfortable will it be to decide about it?",
    needs: "Pick a number, or skip this",
    /** Past it, for whoever has nothing left to pick, nothing near, or no wish to. */
    skip: "Nothing to pick, or not now",
    /** What the record goes by. Nobody is asked to name it. */
    unnamed: "One small thing",
  },
  discomfort: { low: "not at all", high: "the most I can imagine" },
  tryDecide: {
    title: "What happens to it?",
    body: "Hold it for a moment.",
    options: {
      keep: "Keep it",
      letGo: "Let it go",
      maybe: "Not sure yet",
    } satisfies Record<NonNullable<FirstTry["decision"]>, string>,
    needs: "Pick one, or skip this",
    /** Over the second glass, once they have decided. */
    question: "How uncomfortable do you feel now?",
  },
  /**
   * Under the two glasses, which show the numbers. The endings look at what they chose: nobody who
   * wasn't sure is told that they decided.
   */
  tryResult: {
    guess: "Your guess",
    end: "How it felt",
    easier: {
      title: "Easier than you guessed",
      text: "When something feels hard later on, you can think back to this.",
    },
    same: { title: "Your guess was close", text: "" },
    harder: { title: "Harder than you guessed", text: "That happens. It’s worth knowing." },
    /** "Not sure yet", whatever the two numbers are. */
    unsure: { title: "It can wait", text: "" },
  },

  hope: {
    title: "What would you like to be able to do at home?",
    /** The first question says how many there are, and that none of them has to be answered. */
    help: "A few questions, about five minutes. You can skip any of them.",
    /** Saved as they are, so they read well wherever the app shows them again. */
    options: [
      "Have someone over for coffee",
      "Cook a real meal",
      "Sleep well in my own bed",
      "Get back to a hobby I miss",
      "Let a repair person in",
      "Feel calm when I come home",
    ],
    /** The last of the ready answers. It is no hope to keep: it leads to the two questions about it. */
    letter: letterWords.title,
    own: { label: "In your own words", placeholder: "Such as having my sister to stay" },
    needs: "Pick one or write one, or skip this",
  },

  room: {
    title: "Which room matters most to you?",
    body: "You can add more later.",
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
    /** The same, for whoever has a letter: the first step about that one comes before. */
    afterLetter: "Thank you for saying so. That comes right after the first step for your letter.",
  },

  /** The six questions of the second day. */
  habits: {
    title: "What gets in the way?",
    help: "Your answers pick a good place to start. You can change it.",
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
      rarely: "No",
    } satisfies Record<HowOften, string>,
  },

  /** The questions of the third day: how things come in, and the rest about safety. */
  home: {
    /** Over the short questions about safety, which share a page. */
    title: "Is it safe at home?",
    questions: {
      comesIn: "How do things usually come in?",
      paths: wayOut,
      exits: "Can you get out through every outside door?",
      stove: "Is the stove clear of anything that could burn?",
      heaters: "Is there open space around every heater?",
      alarms: "Do you have a smoke alarm that works?",
    } satisfies Record<HomeQuestion, string>,
    comesIn: {
      help: "Free things count as much as bought ones.",
      options: {
        bought: { label: "I buy them", detail: "Stores, online, thrift shops, yard sales" },
        free: { label: "They’re free", detail: "Giveaways, samples, free tables" },
        gift: { label: "People give them to me", detail: "Presents, things passed down" },
        found: { label: "I find them", detail: "On the curb, on a walk" },
      } satisfies Record<Route, Choice>,
    },
    answers: safetyAnswers,
    note: "Thank you for saying so. That comes first now.",
  },
  /** In place of Continue being ready, on every page of those questions. */
  needs: "Pick an answer, or skip this",

  roadmap: {
    title: "Your five habits",
    body: "One at a time. This is the one to start with.",
    /** When it is opened again later. `building` is false once all five feel settled. */
    again: (building: boolean) =>
      building
        ? "One at a time, in your order. Open any of them."
        : "All five feel settled. Come back to any of them when you like.",
    /** On the first that isn't settled. */
    now: "You’re on this one now",
    /** The habit they are on, or any other: theirs to say, and to take back. */
    settle: "This one feels settled",
    /** Under a habit that is. */
    settled: "You said this one feels settled.",
    unsettle: "Work on this again",
    /** Said once, in place of the button that was tapped. */
    said: {
      settled: "Good. You can always come back to it.",
      next: (habit: string) => `Next: ${habit}.`,
      again: "It’s back on your list.",
    },
    undo: "Undo",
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
    /** The names of the lessons, and of the habits wherever else they stand. */
    habits: {
      reflect: {
        title: "Looking back each evening",
        what: "Two minutes to write down what came in, what went out and how the day was.",
        tonight: "Tonight, open Clearing before bed and write about today. One line is plenty.",
      },
      pause: {
        title: "Bringing less in",
        what: "A few questions to ask before you buy, take or accept something. You can still take it.",
        tonight:
          "Tonight, write down anything that came in today. Noticing is where pausing starts.",
      },
      sort: {
        title: "Practicing letting go",
        what: "A few minutes in one small area. You choose what stays, and you notice how it feels.",
        tonight:
          "Tonight, think of one small spot, like a drawer or a bag, and write it down. There’s nothing to sort yet.",
      },
      place: {
        title: "A home for what stays",
        what: "Everything you keep gets a spot of its own, so you can find it and use the room.",
        tonight: "Tonight, pick one thing you use every day and decide where it lives.",
      },
      safe: {
        title: "Safe at home",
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
    },
    button: "This looks right",
  },
};
