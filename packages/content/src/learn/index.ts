/**
 * The words around the lessons: the Learn page, and what is the same in every lesson.
 * The lessons themselves are in course/.
 */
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
  /** Above the lesson that is open now. */
  now: { open: "Today's lesson", inProgress: "Where you stopped" },
  minutes: (n: number) => `About ${n} minutes`,
  start: "Start the lesson",
  resume: "Keep going",
  /** After today's lesson, when the next one opens tomorrow. */
  tomorrow: {
    title: "That's today's lesson done",
    detail: (next: string) => `“${next}” opens tomorrow.`,
  },
  finished: {
    title: (count: number) => `You've done all ${inWords(count)} lessons`,
    detail: "They stay here. Go back to any of them when it helps.",
  },

  path: {
    title: (count: number) => `All ${inWords(count)} lessons`,
    detail: "One opens each day, and it waits until you're ready for it.",
    today: "Open now",
    tomorrow: "Opens tomorrow",
    /** For a screen reader, after the title of a lesson with a check mark. */
    done: "Done. Read it again.",
    /** For a screen reader, after the title of one that comes later. */
    later: "Later",
  },

  more: {
    title: "More to read",
    me: [place("/reframes"), place("/notebook"), place("/history")],
    supporter: [{ route: "/share", ...supporterToday.say }],
  },
};

export const lessonWords = {
  /** Before the example in an empty box, so nobody takes it for something they wrote. */
  example: (text: string) => `For example: ${text}`,

  /** The sorting practice. */
  game: {
    progress: (n: number, total: number) => `${n} of ${total}`,
    piles: "Where does it go?",
    next: "Next thing",
    last: "Look at the piles",
    skip: "Skip the practice",
    again: "Do it again",
    empty: "Nothing",
  },

  ending: {
    title: "That's today's lesson done",
    /** For `CourseDay.closing`, which says what the lesson was. */
    tonight: "Your look-back will be on the Today page this evening.",
    tomorrow: learnWords.tomorrow.detail,
    lookBack: "Look back on today",
    done: "Done",
    last: (count: number) =>
      `That was the last lesson. All ${inWords(count)} stay on the Learn page, to read again when you like.`,
  },

  /** A lesson opened from a link before its day. */
  notYet: {
    tomorrow: {
      title: (lesson: string) => `“${lesson}” opens tomorrow`,
      body: "One lesson a day leaves you time to try things out. The ones you've done are always open.",
    },
    later: {
      title: (lesson: string) => `“${lesson}” comes a little later`,
      body: (next: string) => `The next lesson for you is “${next}”.`,
    },
    button: "See the lessons",
  },
};
