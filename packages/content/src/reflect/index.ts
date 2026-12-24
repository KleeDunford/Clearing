/**
 * Words for the evening look-back (`/reflect/[date]`). The lines that change from evening to evening
 * are in `lines.ts`: pick one with `lineInTurn` from core. Nothing here says of a day, or of the
 * person, what they haven't said themselves (E15).
 */
import { formatDate } from "@clearing/core";
import type { DateKey, Feeling, LetterFrom, Reflection, Route, WentOut } from "@clearing/core";
import { dayBeliefs } from "../reframes";
import { pileWords } from "../sort";
import { closingLines, thoughtQuestions, thoughtsToRead } from "./lines";

type When = "today" | "yesterday";

const onDay = (when: When) => (when === "today" ? "today" : "yesterday");

export const reflect = {
  nav: {
    /** On every step of a day that isn't saved: what is there so far is a full look-back. */
    saveNow: "Save and stop here",
    /** On the last one. */
    save: "Save",
    /** Once the day is saved, everything on the page is part of it already. */
    done: "Done",
  },

  /** The whole of a short look-back, on one page. What the app knows already stands first. */
  brief: {
    title: (when: When) => `What did you do ${onDay(when)}?`,
    example: "Such as a call about the letter",
    /** Under what is there already. */
    else: "Anything else?",
    tomorrow: "Tomorrow",
    /** Under it, with what they wrote about it. The date, because after midnight it is that day. */
    visit: (from: LetterFrom, day: DateKey) =>
      `${from === "court" ? "Court date" : "Inspection"} on ${formatDate(day)}`,
    /** To how the day was, and how they were. */
    more: (when: When) => (when === "today" ? "How was the day?" : "How was yesterday?"),
  },

  /** Under the title, once: a letter about their home makes it shorter until it is settled. */
  letter: {
    short: "It’s one page while your letter is open. You can change that in Settings.",
    usual:
      "Your letter is settled, so these are the usual questions. You can change that in Settings.",
  },

  /** For somebody who is here for another person: one page. */
  family: {
    title: (when: When) => `Look back on ${onDay(when)}`,
    day: "How was the day?",
    you: "How were you?",
    moment: "A moment to keep",
    example: "Such as the old radio, and how we laughed",
  },

  cameIn: {
    title: (when: When) => `What came in ${onDay(when)}?`,
    /** While nothing is on the page: the one tap, and the way on when only half of that is true. */
    quiet: (when: When) => `Nothing ${onDay(when)}`,
    onlyOut: "Something went out",
    /** The same tap under what they left where it was. */
    quietElse: "Nothing else",
    /** The way on, when something went out already. */
    nothing: "Nothing came in",
    add: "Add something",
    what: { label: "What was it?", placeholder: "Such as a lamp" },
    how: "How did it come in?",
    routes: {
      bought: "Bought",
      gift: "Given to me",
      found: "Found",
      free: "Free",
    } satisfies Record<Route, string>,
    /** After the name of the thing, on the day's page: "Blue lamp, given to me". */
    routeSaid: {
      bought: "bought",
      free: "free",
      gift: "given to me",
      found: "found",
    } satisfies Record<Route, string>,
    /** They told the app when it happened, under "Something is tempting me". */
    fromEarlier: "from earlier",
    /** Something they wanted and left where it was: one more thing to add. */
    left: {
      add: "I left something there",
      left: "You left it there",
      waiting: "Still waiting",
    },
    /** Something from an online store, on the evening they bought it. */
    ordered: "Ordered",
    /** On the day it is there. */
    arrived: {
      add: (what: string, when: When) => `${what}: it came ${onDay(when)}`,
      came: (when: When) => `It came ${onDay(when)}`,
    },
  },

  wentOut: {
    title: (when: When) => `Did anything go out ${onDay(when)}?`,
    nothing: "Nothing went out",
    /** Over what they decided to let go and is still at home, by name. */
    waiting: "Waiting to leave",
    /** When that is more than a few. */
    waitingMore: "Show the others",
    add: "Add something",
    /** When there is something waiting over it. */
    addElse: "Add something else",
    what: { label: "What was it?", placeholder: "Such as old towels" },
    how: "Where did it go?",
    ways: {
      donate: "Donated",
      giveTo: "Given to someone",
      putOut: "Given away for free",
      recycle: "Recycled",
      bin: "Trash",
      sell: "Sold",
      return: "Sent back",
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
      return: "sent back",
      others: "taken by someone else",
    } satisfies Record<NonNullable<WentOut["way"]>, string>,
    /** One thing they decided about by itself. */
    fromEarlier: "from earlier",
    /** A sort or a Maybe box goes by its place, and the place is still there. */
    piles: {
      sort: pileWords.some,
      maybeBox: (label: string) => (label ? `The Maybe box “${label}”` : "A Maybe box"),
    },
  },

  /** For an entry they chose not to name. */
  unnamed: "Something",
  addAnother: "Add another",
  changeItem: "Opens it so you can change it",
  removeItem: (what: string) => (what ? `Take off the list: ${what}` : "Take this off the list"),
  /** Stays where the line was, for a finger that slipped. */
  removed: (what: string) => `Off the list: ${what}`,
  putBack: "Put it back",

  /** How the day was, and the one plain place to write. */
  day: {
    title: (when: When) =>
      when === "today" ? "How was the day overall?" : "How was yesterday overall?",
    /** After the one tap, over the title. */
    saved: "Your day is saved",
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
    example: "Such as a call from my sister",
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
      options: dayBeliefs,
      /** When some are ticked already. */
      filled: "The ticks are what you said earlier.",
    },
  },

  /** The question is the title, and names the box under it. Never after a hard day. */
  thought: {
    over: "If you like",
    questions: thoughtQuestions,
    /** Off until they tick it: what isn't kept never comes back by itself. */
    keep: "Keep this to read again",
    /** Over something they kept before, and over the question it was the answer to. */
    past: (date: string) => `You kept this on ${date}`,
    notAgain: "Don’t show me this again",
    notAgainDone: "You won’t see that one here again.",
    /** Folded away, for someone too tired to write. */
    read: "Read a thought instead",
    readings: thoughtsToRead,
  },

  /** The end: the day itself, and nothing that asks for anything. */
  closing: {
    /** The number stays with its month. */
    title: (date: string) => `${date.replace(/ (?=\d)/, "\u00a0")} is written down.`,
    /** After a hard day. The others have none. */
    lines: closingLines,
    /** After a hard day too, over whoever came by. */
    talk: "I’d like to talk to someone",
    done: "Done",
  },

  /** On a day's page, right after they have changed it. */
  changed: {
    saved: "Your changes are saved.",
    undo: "Put it back the way it was",
    undone: "It’s back the way it was.",
  },

  /** Opening a day too old to write. */
  tooOld: {
    title: "This day is closed",
    body: "You can write about today and yesterday. Nothing is lost by leaving a day blank.",
    button: "Look back on today",
  },
};
