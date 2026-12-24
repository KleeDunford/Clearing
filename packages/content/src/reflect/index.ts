/**
 * Words for the evening look-back (`/reflect/[date]`). The lines that change from evening to evening
 * are in `lines.ts`: pick one with `lineInTurn` from core. No day's words are warmer than another's.
 */
import type { Feeling, FollowOn, Reflection, Route, WayOut } from "@clearing/core";
import { beliefLabels } from "../reframes";
import { pileWords } from "../sort";
import { closingLines, thoughtQuestions, thoughtsToRead } from "./lines";

type When = "today" | "yesterday";

export const reflect = {
  nav: {
    /** What is there so far is a full look-back. */
    saveNow: "Save and stop here",
    save: "Save my day",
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
      putOut: "Given away for free",
      recycle: "Recycled",
      bin: "Trash",
      sell: "Sold",
      return: "Returned",
    } satisfies Record<WayOut, string>,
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
    blank: "You can leave this blank",
  },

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
      /** When some are ticked already. */
      filled: "The ticks are from your Pauses and sorts.",
    },
    /** When that day's practice has both a guess and an end rating. */
    guess: (guess: number, end: number) =>
      `When you sorted, you guessed ${guess} for how uncomfortable it would be. It ended at ${end}.`,
  },

  /** The question is the title. All of it can be left blank. */
  thought: {
    over: "One kinder thought",
    questions: thoughtQuestions,
    placeholder: "Write here, or leave it blank",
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
    done: "That’s all for now",
  },

  followOn: {
    /** Said straight after the closing line, as a quiet link. */
    help: { title: "Would it help to talk to someone?" },
    /** Not "for next time": that would make a slip of the day they had. */
    reframes: { title: "One kind thought about the day" },
  } satisfies Partial<Record<FollowOn["kind"], { title: string }>>,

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
