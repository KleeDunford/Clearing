/**
 * Words for the evening look-back (`/reflect/[date]`). The lines that change from evening to evening
 * are in `lines.ts`: pick one with `lineInTurn` from core. No day's words are warmer than another's.
 */
import type { Feeling, Reflection, Route, WentOut } from "@clearing/core";
import { beliefLabels } from "../reframes";
import { pileWords } from "../sort";
import { closingLines, thoughtQuestions, thoughtsToRead } from "./lines";

type When = "today" | "yesterday";

export const reflect = {
  nav: {
    /** On every step: what is there so far is a full look-back. */
    saveNow: "Save and stop here",
    /** Closing it with something written. The X at the top goes back to the page. */
    leave: {
      title: "Stop here for now?",
      body: (when: When) =>
        when === "today"
          ? "You can finish this until the end of tomorrow. After that, it’s saved the way you left it."
          : "You can finish this until the end of today. After that, it’s saved the way you left it.",
      save: "Save what’s here",
      later: "Finish it later",
      discard: "Leave without saving",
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
    what: { label: "What was it?", placeholder: "Such as a lamp" },
    how: "How did it come in?",
    routes: {
      bought: "Bought",
      free: "Free",
      gift: "Given to me",
      found: "Found",
    } satisfies Record<Route, string>,
    /** After the name of the thing, on the day's page: "Blue lamp, a gift". */
    routeSaid: {
      bought: "bought",
      free: "free",
      gift: "a gift",
      found: "found",
    } satisfies Record<Route, string>,
    /** They told the app when it happened, under "Something is tempting me". */
    fromEarlier: "from earlier",
    /** Things they wanted and left where they were. */
    left: {
      label: "Did you want something and leave it there?",
      add: "Yes",
      addMore: "Something else",
      left: "You left it there",
      waiting: "Still waiting",
    },
  },

  wentOut: {
    title: (when: When) =>
      when === "today" ? "Did anything go out today?" : "Did anything go out yesterday?",
    nothing: "Nothing went out",
    add: "Add something",
    what: { label: "What was it?", placeholder: "Such as old towels" },
    how: "Where did it go?",
    ways: {
      donate: "Donated",
      giveTo: "Given to someone",
      putOut: "Given away for free",
      recycle: "Recycled",
      bin: "Trash",
      sell: "Sold",
      return: "Returned",
      others: "Someone else took it",
    } satisfies Record<NonNullable<WentOut["way"]>, string>,
    /** After the name of the thing, on the day's page: "Old towels, to the trash". */
    waySaid: {
      donate: "donated",
      giveTo: "given to someone",
      putOut: "given away for free",
      recycle: "recycled",
      bin: "to the trash",
      sell: "sold",
      return: "returned",
      others: "taken by someone else",
    } satisfies Record<NonNullable<WentOut["way"]>, string>,
    fromSort: "from your sort",
    /** A sort or a Maybe box the app filled in goes by its place, and the place is still there. */
    piles: {
      sort: pileWords.some,
      maybeBox: (label: string) => (label ? `The Maybe box “${label}”` : "A Maybe box"),
    },
    /** Next to a pile that was to leave that day (core's `isPlanned`). */
    planned: "Take this off the list if it’s still at home.",
  },

  /** For an entry they chose not to name. */
  unnamed: "Something",
  addAnother: "Add another",
  changeItem: "Opens it so you can change it",
  removeItem: (what: string) => (what ? `Take off the list: ${what}` : "Take this off the list"),
  /** Stays where the line was, for a finger that slipped. */
  removed: (what: string) => `Off the list: ${what}`,
  putBack: "Put it back",

  /** How the day was, and the one plain place to write. It is the last page of a short look-back. */
  day: {
    title: (when: When) =>
      when === "today" ? "How was the day overall?" : "How was yesterday overall?",
    body: "This is about the day, not about you.",
    /** After the one tap, over the title. */
    saved: "Your day is saved",
    quietBody: "This is extra. You can stop whenever you like.",
    done: "Done",
    /** After the one tap, for a quiet day with more to it. */
    more: "Write a little more",
    ratings: {
      1: "Hard",
      2: "A bit hard",
      3: "In between",
      4: "Fairly good",
      5: "Good",
    } satisfies Record<NonNullable<Reflection["dayRating"]>, string>,
    note: (when: When) => `Anything you want to remember about ${when}?`,
    example: "For example, my sister called",
  },

  felt: {
    title: (when: When) => (when === "today" ? "And how were you?" : "And how were you yesterday?"),
    body: "Pick any that fit.",
    feelings: {
      calm: "Calm",
      hopeful: "Hopeful",
      proud: "Proud",
      tired: "Tired",
      lonely: "Lonely",
      anxious: "Anxious",
      sad: "Sad",
      angry: "Angry",
      ashamed: "Ashamed",
      bored: "Bored",
      overwhelmed: "Overwhelmed",
      irritated: "Irritated",
    } satisfies Record<Feeling, string>,
    /** The four kinds of reason. Hidden until `beliefsIntroduced` says so. */
    reasons: {
      title: "If deciding was hard, what made it hard?",
      options: beliefLabels,
      /** When some are ticked already. */
      filled: "The ticks are what you said earlier.",
    },
  },

  /** The question is the title, and names the box under it. Never after a hard day. */
  thought: {
    over: "One kinder thought",
    questions: thoughtQuestions,
    /** Off until they tick it: what isn't kept never comes back by itself. */
    keep: "Keep this to read again",
    /** Over something they kept before. */
    past: (date: string) => `You kept this on ${date}`,
    notAgain: "Don’t show me this again",
    notAgainDone: "You won’t see that one here again.",
    /** Folded away, for someone too tired to write. */
    read: "Or read one instead",
    readings: thoughtsToRead,
  },

  /** True of today and of yesterday, morning or night. */
  closing: {
    title: "Your day is saved",
    lines: closingLines,
    /** After a hard day, as easy to press as the visitor's story and above it. */
    talk: "Would it help to talk to someone?",
    done: "That’s all for now",
  },

  /** A saved day they began to change and left. */
  halfChanged: {
    body: "You started to change this day and didn’t finish.",
    goOn: "Go on with it",
    drop: "Leave it as it was",
  },

  /** Opening a day too old to write. */
  tooOld: {
    title: "This day is closed",
    body: "You can write about today and yesterday. Nothing is lost by leaving a day blank.",
    button: "Look back on today",
  },
};
