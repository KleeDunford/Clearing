/**
 * The words around the lessons: the Learn page, and what is the same in every lesson.
 * The lessons themselves are in course/.
 */
import type { LessonReason, LessonStatus, Place } from "@clearing/core";
import { onramp } from "../onramp";
import { patternWords } from "../patterns";
import { supporterToday } from "../supporter";
import { tools } from "../tools";

/** A place someone can go to read. Its words are the ones the All tools page uses. */
const place = (route: string) => {
  const link = tools.groups.flatMap((group) => group.links).find((l) => l.route === route);
  if (!link) throw new Error(`No words for ${route}`);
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
  /** Under the lesson that is suggested: why this one. Nothing for one they are in already. */
  why(reason: LessonReason): string {
    switch (reason.kind) {
      case "started":
        return "";
      case "first":
        return "Why this one? Everyone starts here.";
      case "comesIn":
        return "Why this one? You said things come in free, or found.";
      case "freeFinds":
        return "Why this one? Some of what tempts you is free.";
      case "next":
        return "Why this one? It’s the next one in order.";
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
  finished: {
    title: (count: number) => `You’ve done all ${inWords(count)} lessons`,
    detail: "They stay here. Go back to any of them when it helps.",
  },

  list: {
    title: (count: number) => `All ${inWords(count)} lessons`,
    detail: "One a day is plenty. They’re all open, so read any of them whenever you like.",
    /** At the end of a lesson's row. One that hasn't been read has nothing there. */
    status: {
      done: "Read",
      inProgress: "Started",
      open: "Today",
      tomorrow: "Tomorrow",
      later: "",
    } satisfies Record<LessonStatus, string>,
  },

  more: {
    title: "More to read",
    me: [place("/roadmap"), place("/reframes")],
    supporter: [
      { route: "/share", ...supporterToday.say },
      { route: "/share/home", ...supporterToday.home },
    ],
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
    needs: "Pick a pile first. Any of them is fine.",
    last: "Look at the piles",
    skip: "Skip the practice",
    again: "Do it again",
    empty: "Nothing",
  },

  /** The title is `learnWords.tomorrow.title`, or `finished.title` after the last lesson. */
  ending: {
    tonight: "Your look-back will be on the Today page this evening.",
    lookBack: "Look back on today",
    done: "Done",
    stay: "All the lessons stay on the Learn page. Go back to any of them when it helps.",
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
    /** The last time they rated a sort: their guess, and the hardest moment. */
    guess: ({ guess, was }: { guess: number; was: number }) =>
      was < guess
        ? `You have one already. Last time you guessed ${guess}, and it was ${was}.`
        : was > guess
          ? `You have one already. Last time you guessed ${guess}, and it was ${was}. It can go that way too.`
          : `You have one already. Last time you guessed ${guess}, and that’s what it was.`,
    /** After they guess where things tempt them most. `guess` is null for "no idea". */
    places(guess: Place | null, top: Place | null): string {
      if (top === null) return "In what you’ve written down so far, no one place stands out.";
      const said = patternWords.headline({ code: "place", place: top, counts: [] });
      if (guess === null) return said;
      const same = guess === top || (guess === "curbside" && top === "freeTable");
      return same
        ? `That’s what you’ve written down too. ${said}`
        : `What you’ve written down says something else. ${said}`;
    },
  },
};
