/**
 * The words around the lessons: the Learn page, and what is the same in every lesson.
 * The lessons themselves are in course/.
 */
import type { LessonReason, PlaceMost, Rating10 } from "@clearing/core";
import { onramp } from "../onramp";
import { patternWords } from "../patterns";
import { guessedLine } from "../sort";
import { wordsFor } from "../supporter";
import { tools } from "../tools";
import type { ToolLink } from "../tools";

/** The roadmap, in the words and with the drawing of the All tools page. */
const roadmap = () => {
  const link = tools.groups.flatMap((group) => group.links).find((l) => l.route === "/roadmap");
  if (!link) throw new Error("No words for the roadmap");
  return link;
};

const numbers: Record<number, string> = { 4: "four", 10: "ten" };
const inWords = (count: number) => numbers[count] ?? String(count);

export const learnWords = {
  title: "Learn",
  /** Over the title of the lesson that is suggested now. */
  now: {
    open: (minutes: number) => `Today’s lesson, about ${minutes} minutes`,
    inProgress: "Where you stopped",
  },
  start: "Start the lesson",
  resume: "Keep going",
  /** Under the lesson that is suggested: why this one. Blank when there's no more to it than order. */
  why(reason: LessonReason): string {
    switch (reason.kind) {
      case "started":
      case "next":
        return "";
      case "freeThings":
        return "Why this one? You’ve come across free things more than once.";
      case "first":
        return "Why this one? Everyone starts here.";
      case "comesIn":
        return "Why this one? You said things come in free, or found.";
      case "habit":
        return reason.said === "next"
          ? `Why this one? It goes with the habit you’re on: “${onramp.roadmap.habits[reason.habit].title}”.`
          : `Why this one? ${onramp.roadmap.reasons[reason.said]}`;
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
  /** Before the example in an empty box, so nobody takes it for something they wrote. */
  example: (text: string) => `For example: ${text}`,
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
    skip: "Skip the practice",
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
  },
};
