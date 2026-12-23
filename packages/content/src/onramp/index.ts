/** Words for the first run (`/welcome`), and for the roadmap (`/roadmap`) it ends with. */
import type {
  FIRST_SAFETY_ITEMS,
  FirstTry,
  HabitKey,
  HowOften,
  RoadmapReason,
  RoadmapStep,
  RoomKind,
  Route,
  SafetyAnswer,
  StickingPoint,
} from "@clearing/core";

interface Choice {
  label: string;
  detail?: string;
}

export const onramp = {
  nav: {
    continue: "Continue",
    skip: "Skip this",
    back: "Back",
    progress: (step: number, total: number) => `Step ${step} of ${total}`,
    stop: {
      title: "Stop for now?",
      body: "Your answers are kept. You can pick up from here next time.",
      stop: "Stop for now",
      stay: "Keep going",
    },
  },

  who: {
    title: "Hello. Who is this for?",
    body: "Clearing is for anyone who finds it hard to let things go and wants more room to live.",
    me: "For me",
    supporter: "For someone I care about",
    /** A quiet link, for a new phone or an erased one. */
    backup: "I have a backup to bring back",
  },

  about: {
    me: {
      title: "What Clearing is",
      points: [
        {
          title: "It's self-help",
          text: "Short lessons and a little practice each day. It isn't treatment, and it doesn't replace a doctor or a therapist.",
        },
        {
          title: "You decide, always",
          text: "You can keep anything, skip anything and stop at any time. Nobody will tell you to throw something away.",
        },
        {
          title: "Your notes stay with you",
          text: "They're kept on this phone or computer. They go nowhere unless you turn on backup or share them yourself.",
        },
      ],
      button: "Continue",
    },
    supporter: {
      title: "How this can help",
      points: [
        {
          title: "Four short lessons for you",
          text: "What tends to help, what tends to make things harder, and what to say. It's self-help, not treatment.",
        },
        {
          title: "Their things stay their choice",
          text: "Nothing here asks you to sort, move or throw away what belongs to someone else.",
        },
        {
          title: "Your notes stay with you",
          text: "They're kept on this phone or computer. Clearing never sends them to the person you care about.",
        },
      ],
      button: "Start the first lesson",
    },
    help: "Need help right now?",
  },

  wishes: {
    title: "What would you do with a clear room?",
    body: "Tick any you like, or write your own.",
    /** Saved as they are, so they read well wherever the app shows them again. */
    options: [
      "Have someone over for coffee",
      "Cook a real meal",
      "Sleep well in my own bed",
      "Eat at the table",
      "Have family stay the night",
      "Find things when I need them",
      "Get back to a hobby I miss",
      "Feel calm when I come home",
      "Let a repair person in",
    ],
    why: {
      label: "In your own words",
      help: "Clearing will bring this back to you when a choice is hard.",
      placeholder: "I'd like to have my sister to stay",
    },
  },

  room: {
    title: "Which room matters most to you?",
    body: "One is enough for now. You can add more later.",
    kinds: {
      kitchen: "Kitchen",
      bedroom: "Bedroom",
      living: "Living room",
      bathroom: "Bathroom",
      hall: "Hall or stairs",
      dining: "Dining room",
      office: "Office or spare room",
      garage: "Garage or basement",
      outside: "Yard or porch",
      other: "Somewhere else",
    } satisfies Record<RoomKind, string>,
    name: { label: "What do you call it?", placeholder: "The back room" },
    purposeTitle: "What would you like to use it for?",
    purposes: {
      kitchen: ["Cook at the stove", "Make breakfast", "Wash the dishes"],
      bedroom: ["Sleep in the bed", "Get dressed with room to move", "Walk to the bed safely"],
      living: ["Sit on the couch", "Have someone over", "Watch TV together"],
      bathroom: ["Use the shower", "Reach the sink", "Keep clean towels within reach"],
      hall: ["Walk through safely", "Open the front door all the way", "Use the stairs safely"],
      dining: ["Eat at the table", "Have people for dinner", "Do a puzzle or a craft"],
      office: ["Pay bills at the desk", "Have a guest stay", "Work on a hobby"],
      garage: ["Park the car", "Find the tools", "Reach the furnace or the breaker box"],
      outside: ["Sit outside", "Grow something", "Walk to the door safely"],
      other: ["Use it for what it's meant for", "Walk through safely", "Find what I need"],
    } satisfies Record<RoomKind, string[]>,
    own: { label: "Or write it yourself", placeholder: "Bake with my grandson" },
  },

  comesIn: {
    title: "How do things usually come in?",
    body: "Pick as many as fit. Free things count as much as bought ones.",
    options: {
      bought: { label: "I buy them", detail: "Stores, online, thrift shops, yard sales" },
      free: { label: "They're free", detail: "Giveaways, samples, free tables" },
      gift: { label: "People give them to me", detail: "Presents, hand-me-downs" },
      found: { label: "I find them", detail: "On the curb, on a walk" },
    } satisfies Record<Route, Choice>,
  },

  sticking: {
    title: "What gets in the way?",
    body: "Six short questions. There's no score. Your answers decide what comes first.",
    progress: (n: number, total: number) => `Question ${n} of ${total}`,
    questions: {
      incoming: "Do things keep coming in?",
      deciding: "Is it hard to decide what to do with a thing?",
      noPlace: "Are there things you keep that have no place of their own?",
      gettingAround: "Is it hard, or not safe, to get around at home?",
      thread: "Do you start on a spot, then lose the thread?",
      unaware: "Do things pile up before you notice?",
    } satisfies Record<StickingPoint, string>,
    answers: {
      often: "Often",
      sometimes: "Sometimes",
      rarely: "Not really",
    } satisfies Record<HowOften, string>,
    /** `answered` is how many they have answered. Those still count. */
    skip: (answered: number) => (answered ? "Skip the rest" : "Skip these questions"),
  },

  safety: {
    title: "A quick look at safety",
    body: "Think of your home as it is today. This helps decide what comes first.",
    questions: {
      exits: "Can you get out through every outside door?",
      paths: "Can you walk from your bed to the front door without stepping over things?",
      stove: "Is the stove clear of anything that could burn?",
      heaters: "Is there open space around every heater?",
      alarms: "Do you have a smoke alarm that works?",
    } satisfies Record<(typeof FIRST_SAFETY_ITEMS)[number], string>,
    /** `na` is offered for the items in core's `MAY_BE_MISSING`. */
    answers: {
      ok: "Yes",
      problem: "No",
      unsure: "Not sure",
      na: "I don't have one",
    } satisfies Record<SafetyAnswer, string>,
    /** Shown once any answer is "No". Core then puts that habit first. */
    note: "Thank you for saying so. Keeping the way clear will come first on your roadmap.",
    help: "In danger now? Open Help",
  },

  tryGuess: {
    title: "Try one small thing",
    body: "Pick one thing within reach. Something easy, like a receipt or an empty box. This takes about two minutes.",
    thing: { label: "What is it? You can skip this.", placeholder: "An old receipt" },
    /** Saved as the thing's name when they leave the box blank. */
    unnamed: "One small thing",
    question: "How uncomfortable do you think it will be to decide about it?",
    button: "I've picked one",
    skip: "Not today",
  },
  discomfort: { low: "not at all", high: "the most I can imagine" },
  tryDecide: {
    title: "Now you decide",
    body: "Hold it for a moment. What would you like to do with it? Every answer is fine.",
    options: {
      keep: { label: "Keep it", detail: "Put it where it lives" },
      letGo: { label: "Let it go", detail: "Trash, recycling, or give it away" },
      maybe: { label: "Not sure yet", detail: "Leave it where it is for now" },
    } satisfies Record<NonNullable<FirstTry["decision"]>, Choice>,
  },
  tryRate: {
    title: "How was that?",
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
      text: `You guessed ${guess}, and that's how it felt. You knew what was coming, and you decided.`,
    }),
    harder: (guess: number, end: number) => ({
      title: "Harder than you guessed",
      text: `You guessed ${guess}. It ended at ${end}. That's good to know, and it's why we start small. You decided.`,
    }),
    note: "That was your first practice: guess, decide, notice how it felt.",
  },

  roadmap: {
    title: "Your roadmap",
    body: "Five habits, one at a time. This is the one to start with.",
    /** When it is opened again later. `building` is false once all five have become habits. */
    again: (building: boolean) =>
      building
        ? "Five habits, one at a time. The open one is the one you're building now."
        : "Five habits, and from what you've written down, all of them are becoming yours.",
    /** Under a habit they have moved on from. */
    settled: "This one is becoming a habit.",
    laterTitle: "Later, when you're ready",
    reasons: {
      incoming: "You said things keep coming in.",
      deciding: "You said it's hard to decide.",
      noPlace: "You said some things have no place of their own.",
      gettingAround: "You said it's hard to get around at home.",
      thread: "You said you lose the thread.",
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
          "Tonight, think of one small spot, like a drawer or a bag, and write it down. There's nothing to sort yet.",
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
          "Tonight, clear the path from your bed to the door. Move things to one side. Nothing has to go.",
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

  reminder: {
    title: "Would you like an evening reminder?",
    body: "One short message, at the time you pick, to look back on your day. You can turn it off at any time.",
    times: [
      { value: "19:00", label: "7:00 PM" },
      { value: "20:00", label: "8:00 PM" },
      { value: "21:00", label: "9:00 PM" },
    ],
    other: "Another time",
    earlier: "Earlier",
    later: "Later",
    /** Next to the button. If the phone says no, keep `reminder` null and say so. */
    permission: "Your phone may ask if Clearing can send you notifications.",
    blocked:
      "Your phone is blocking this, so there's no reminder for now. You can turn it on later in Clearing's Settings.",
    /** `time` is like "8:00 PM". On a small screen the times can be out of sight. */
    yes: (time: string) => `Remind me at ${time}`,
    no: "No, thank you",
  },
};
