/**
 * The words around the lessons: the Learn page, and what is the same in every lesson.
 * The lessons themselves are in course/.
 */
import type { LessonReason, PlaceMost, Rating10, SafetyItem } from "@clearing/core";
import { onramp } from "../onramp";
import { patternWords } from "../patterns";
import { safetyWords } from "../safety";
import { guessedLine } from "../sort";
import { wordsFor } from "../supporter";
import { tools } from "../tools";
import type { ToolLink } from "../tools";

/** The page of the five habits, in the words and with the drawing of the All tools page. */
const roadmap = () => {
  const link = tools.groups.flatMap((group) => group.links).find((l) => l.route === "/roadmap");
  if (!link) throw new Error("No words for the roadmap");
  return link;
};

const numbers: Record<number, string> = { 4: "four", 10: "ten" };
const inWords = (count: number) => numbers[count] ?? String(count);

const left = (minutes: number) =>
  minutes === 1 ? "About a minute left" : `About ${minutes} minutes left`;

export const learnWords = {
  title: "Learn",
  /** Over the title of the lesson that is suggested now. */
  now: {
    open: (minutes: number) => `Today’s lesson, about ${minutes} minutes`,
    inProgress: "Where you stopped",
  },
  start: "Start the lesson",
  resume: "Continue",
  /** Under the lesson that is suggested: what they said that brings it up. Blank when nothing does. */
  why(reason: LessonReason): string {
    switch (reason.kind) {
      case "started":
      case "next":
        return "";
      case "freeThings":
        return "You’ve come across free things more than once.";
      case "comesIn":
        return "You said things come in free, or found.";
      case "habit":
        return onramp.roadmap.reasons[reason.said];
    }
  },
  /** After today's lesson. The next one is suggested tomorrow, and can be read now. */
  tomorrow: {
    title: "That’s today’s lesson done",
    detail: (next: string) => `Next is “${next}”, tomorrow or whenever you like.`,
  },
  /** When none is left. `count` is null when the ones left are about what they do already. */
  finished: {
    title: (count: number | null) =>
      count === null
        ? "That’s the last of the lessons"
        : `You’ve done all ${inWords(count)} lessons`,
    detail: "Go back to any of them when it helps.",
  },

  /** Once none is left: one page of a lesson a week, or something they wrote in one. */
  again: {
    from: (lesson: string) => `This week, from “${lesson}”`,
    open: "Open the lesson",
  },

  /** What is still to come. */
  list: {
    title: "More lessons",
    detail: "All open. One a day is plenty.",
    /** At the end of the row of a lesson they stopped in. */
    started: "Started",
    /** In place of what the lesson is about, for one about something they do already. */
    known: "You do this already.",
  },
  /** Closed, under the rest. */
  read: {
    label: (count: number) => `Lessons you’ve read (${count})`,
    /** For a screen reader, on each of them. */
    done: "Read",
  },

  /** The one place to go on to from here. */
  roadmap: roadmap(),
  supporterMore: {
    title: "More to read",
    /** `together`: they live with the person they help. */
    links: (together: boolean): ToolLink[] => {
      const { today, art } = wordsFor(together);
      return [
        { route: "/share", spot: "chairs", ...today.say },
        { route: "/share/home", spot: "nightLight", ...today.home },
        { route: "/share/room", spot: art.room, ...today.room },
        { route: "/share/showing", spot: "phone", ...today.showing },
      ];
    },
  },
};

export const lessonWords = {
  /**
   * Over the title of every card but the first, which has the name of the lesson there. On Learn it
   * is over the lesson they stopped in.
   */
  left,
  /** On the first card, once. */
  stop: (minutes: number) =>
    `About ${minutes} minutes. Any page is a good place to stop, and you can skip any question.`,
  /** Before the example in an empty box, so nobody takes it for something they wrote. */
  example: (text: string) => `Such as ${text}`,
  /** The line to write on, under the ready ones. */
  own: "In your own words",
  /** The way out of an address that has no lesson. */
  all: "See the lessons",

  /** The sorting practice. */
  game: {
    progress: (n: number, total: number) => `${n} of ${total}`,
    piles: "Where does it go?",
    next: "Next thing",
    /** When the main button is pressed before a pile. */
    needs: "Pick a pile first.",
    last: "Look at the piles",
    skip: "Skip",
    again: "Do it again",
    empty: "Nothing",
  },

  /** The title is `learnWords.tomorrow.title`, or `finished.title` after the last lesson. */
  ending: {
    lookBack: "Look back on today",
    done: "Done",
    stay: "The lessons stay on the Learn page.",
  },

  /** What the app knew before the lesson asked. */
  known: {
    /** Under something they wrote: opens the box again, with their words in it. */
    change: "Change it",
    /** Under the room they are starting with. */
    anotherRoom: "Pick another room",
    /** Over the rules or thoughts they have written in other places. */
    rules: "Rules you’ve written already:",
    thoughts: "Thoughts you’ve written already:",
  },

  /** From what they've written down in the app. */
  told: {
    /** The last time they rated a sort. */
    guess: ({ guess, was }: { guess: Rating10; was: Rating10 }) =>
      `You have one from your last sort. ${guessedLine(guess, was)}`,
    /** After they say where things tempt them most: what they've written down, with the count. */
    places: (most: PlaceMost | null) =>
      most
        ? patternWords.placeMost(most)
        : "In what you’ve written down so far, no place stands out.",
    /** What comes first on the safety list, by its one name. */
    safety: (first: SafetyItem) =>
      `First on your safety list: ${safetyWords.items[first].thing}. One small step there is enough for today.`,
  },
};
