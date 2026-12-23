/**
 * Words for the evening look-back (`/reflect/[date]`). Lists of lines change by date: pick one
 * with `lineFor` from core. No day's words are warmer than another's.
 */
import type { Feeling, FollowOn, ReflectClosing, Reflection, Route, WayOut } from "@clearing/core";
import { beliefLabels } from "../reframes";

type Lines = [string, ...string[]];
type When = "today" | "yesterday";

export const reflect = {
  nav: {
    continue: "Continue",
    skip: "Skip this",
    /** What is there so far is a full look-back. */
    saveNow: "Save and stop here",
    save: "Save my day",
    leave: {
      title: "Leave without saving?",
      body: "What you’ve written here hasn’t been saved yet.",
      save: "Save what’s here",
      leave: "Leave without saving",
      stay: "Keep writing",
    },
  },

  cameIn: {
    title: (when: When) => (when === "today" ? "What came in today?" : "What came in yesterday?"),
    body: "It all counts, and none of it is held against you.",
    /** The one-tap day, and the way on when only half of that is true. While both lists are empty. */
    quiet: "Nothing came in or went out",
    onlyOut: "Something went out",
    /** The way on, when something went out already. */
    nothing: "Nothing came in",
    add: "Add something",
    what: { label: "What was it?", placeholder: "You can skip this" },
    how: "How did it come in?",
    routes: {
      bought: "Bought",
      free: "Free",
      gift: "Given to me",
      found: "Found",
    } satisfies Record<Route, string>,
    fromPause: "from your Pause",
    /** Things that tempted them and stayed where they were. */
    left: {
      label: "Did anything tempt you that you left behind?",
      said: (n: number) =>
        n === 0 ? "Not that I noticed" : n === 1 ? "Yes, once" : `Yes, ${n} times`,
      more: "One more thing you left behind",
      fewer: "One fewer thing you left behind",
    },
  },

  wentOut: {
    title: (when: When) =>
      when === "today" ? "Did anything go out today?" : "Did anything go out yesterday?",
    body: "If nothing did, that’s fine too.",
    nothing: "Nothing went out",
    add: "Add something",
    what: { label: "What was it?", placeholder: "You can skip this" },
    how: "Where did it go?",
    ways: {
      donate: "Donated",
      giveTo: "Given to someone",
      recycle: "Recycled",
      bin: "Trash",
      sell: "Sold",
      return: "Returned",
    } satisfies Record<WayOut, string>,
    fromSort: "from your sort",
    /** A sort or a Maybe box the app filled in goes by its place, and the place is still there. */
    piles: {
      sort: (area: string) => (area ? `Things from “${area}”` : "Things you sorted"),
      maybeBox: (label: string) => (label ? `The Maybe box “${label}”` : "A Maybe box"),
    },
    /** Next to a pile that was to leave that day (core's `isPlanned`). */
    planned: "You planned for this to leave. Take it off the list if it’s still at home.",
  },

  /** For an entry they chose not to name. */
  unnamed: "Something",
  addAnother: "Add another",
  changeItem: "Opens it so you can change it",
  removeItem: (what: string) => (what ? `Take off the list: ${what}` : "Take this off the list"),
  /** Stays where the line was, for a finger that slipped. */
  removed: (what: string) => `Off the list: ${what}`,
  putBack: "Put it back",

  felt: {
    title: (when: When) => (when === "today" ? "How did today feel?" : "How did yesterday feel?"),
    body: "Pick any that fit, or none.",
    feelings: {
      calm: "Calm",
      hopeful: "Hopeful",
      proud: "Proud",
      tired: "Tired",
      lonely: "Lonely",
      anxious: "Anxious",
      sad: "Sad",
      bored: "Bored",
      overwhelmed: "Overwhelmed",
      irritated: "Irritated",
    } satisfies Record<Feeling, string>,
    /** The four kinds of reason. Hidden until `beliefsIntroduced` says so. */
    reasons: {
      title: "Did any of these make something hard to pass up or let go?",
      options: beliefLabels,
    },
    /** When that day's practice has both a guess and an end rating. */
    guess: (guess: number, end: number) =>
      `When you sorted, you guessed ${guess} for how uncomfortable it would be. It ended at ${end}.`,
    learned: {
      label: "Did you notice anything?",
      help: "You can leave this blank.",
      placeholder: "For example, the first few minutes were the hardest",
    },
  },

  thought: {
    title: "One kinder thought",
    body: "Answer the question, or write whatever comes. You can leave this blank.",
    prompts: [
      "What would you say to a friend who had this day?",
      "What is one thing you handled, even a small one?",
      "If something was hard to let go, what made it matter to you?",
      "What would you like to remember next time something tempts you?",
      "What did you decide that was yours to decide?",
      "Is there a gentler way to say what you’ve been telling yourself?",
      "What did your home let you do, however small?",
      "What is one thing that can wait?",
      "What went better than you thought it would?",
      "Who or what made the day a little easier?",
    ] satisfies Lines,
    label: "In your own words",
    placeholder: "For example, I’m learning, and this day was part of it",
    /** Over something they wrote before. */
    past: (date: string) => `You wrote this on ${date}`,
    /** Folded away, for someone too tired to write. */
    read: "Or read one instead",
    /**
     * One a night. The library's cards are for a thing in the hand ("even if you put this back"),
     * and in the evening that would be a telling-off. These are true of any day, a slip or not.
     */
    readings: [
      "You’d be gentle with a friend who told you about this day. You can have some of that too.",
      "Holding on often starts as caring: about people, about memories, about waste. The caring can stay, whatever happens to the things.",
      "You can want something and leave it. You can let something go and miss it. Both can be true at once.",
      "Today is one day. It doesn’t decide the next one.",
      "Most homes fill up slowly, over years. It’s fine for making room to take time too.",
      "What you kept, you kept for a reason. You’re allowed to have reasons.",
      "Deciding takes effort, even about small things. If you’re tired, that makes sense.",
      "You don’t have to explain today to anybody. You looked at it, and that’s enough.",
      "A full shelf says nothing about what kind of person you are.",
      "Some days are for practice, and some are for getting through. Both count.",
      "If today was hard, it was hard. You don’t have to find the good in it.",
      "Your home doesn’t have to look like anyone else’s. It has to work for you.",
      "Nothing more has to be decided tonight. The rest will keep until morning.",
    ] satisfies Lines,
  },

  day: {
    title: (when: When) =>
      when === "today" ? "How was the day overall?" : "How was yesterday overall?",
    body: "This is about the day, not about you.",
    /** After the one tap, when the day is saved already. */
    quietBody: "Your day is saved. This is extra.",
    /** After the one tap, for a quiet day with more to it. */
    more: "Write a little more",
    ratings: {
      1: "Hard",
      2: "A bit hard",
      3: "In between",
      4: "Fairly good",
      5: "Good",
    } satisfies Record<NonNullable<Reflection["dayRating"]>, string>,
  },

  /** True of today and of yesterday, morning or night. */
  closing: {
    title: "Your day is saved",
    lines: {
      hard: [
        "That was a hard day. You looked at it anyway, and that counts.",
        "Hard days belong here too. Thank you for writing it down.",
        "Some days are heavy. This one is on the page now, so you can put it down.",
        "You were honest about a hard day. Be easy on yourself now.",
      ],
      cameIn: [
        "Something came in. You wrote it down. That’s the habit.",
        "You noticed, and you were honest about it. That’s the habit at work.",
        "It’s on the page now, and nothing is lost.",
        "Writing it down is the part that counts, and you did it.",
      ],
      practice: [
        "You made some choices, and you wrote them down. That’s the habit.",
        "You decided some things. Now the day can rest.",
        "The choices were yours, and so are these notes. That counts in full.",
        "Whatever you chose, it was your choice. Thank you for looking back.",
      ],
      quiet: [
        "A quiet day, written down. That’s the habit.",
        "Nothing in, nothing out, and you still looked. That counts in full.",
        "Quiet days count as much as busy ones.",
        "All quiet. Thank you for looking back.",
      ],
      usual: [
        "Your day is written down. That’s the habit.",
        "You took a moment for yourself. That counts in full.",
        "You looked at your day, and that’s enough.",
      ],
    } satisfies Record<ReflectClosing, Lines>,
    done: "That’s all for now",
  },

  followOn: {
    /** Said straight after the closing line, as a quiet link. */
    help: { title: "Would it help to talk to someone?" },
    /** Not "for next time": that would make a slip of the day they had. */
    reframes: { title: "Some short thoughts to read" },
  } satisfies Partial<Record<FollowOn["kind"], { title: string }>>,

  /** Opening a day that is already saved, or one too old to write. */
  editing: "You’ve written about this day. You can change it until the end of the next day.",
  tooOld: {
    title: "This day is closed",
    body: "You can write about today and yesterday. Nothing is lost by leaving a day blank.",
    button: "Look back on today",
  },
};
