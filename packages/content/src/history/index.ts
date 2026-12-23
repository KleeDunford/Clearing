/** Words for past look-backs: the list (`/history`) and one day's page. Names, never totals. */

export const history = {
  title: "Your look-backs",
  empty: {
    title: "Nothing here yet",
    body: "Look back on a day, and you’ll find it here.",
    button: "Look back on today",
    /** The pale sample under it. */
    example: {
      words: "Found Dad’s tape measure in the blue drawer.",
      came: ["a library book"],
    },
  },

  /** Under a date, on a line of their own. "Out: things from “the hall closet”, a lamp". */
  cameIn: (things: string[]) => `In: ${names(things)}`,
  wentOut: (things: string[]) => `Out: ${names(things)}`,
  quiet: "Nothing came in or went out",
  /** A day they practiced on. In the person's own words, and it can be blank. */
  sorted: (minutes: number, area: string) =>
    `You sorted${minutes ? ` for ${spelled(minutes)}` : ""}${area ? `: “${area}”` : ""}`,

  /** Days that can still be written, in their place in the list. */
  open: {
    unfinished: "You started this one. Keep going?",
    halfChanged: "You started to change this. Keep going?",
    blank: "You can still write about this day.",
  },

  /** One day's page. */
  day: {
    cameIn: "In",
    wentOut: "Out",
    /** After the name of a thing: "Blue lamp, bought". */
    how: (way: string) => `, ${way.toLowerCase()}`,
    leftTimes: (n: number) =>
      n === 1
        ? "Something tempted you, and you left it behind."
        : `Something tempted you ${n === 2 ? "twice" : `${n} times`}, and you left it behind.`,
    hardest: "What was hardest",
    easier: "What was easier",
    /** `feelings` are the words from the look-back: "You felt tired and proud." */
    felt: (feelings: string[]) => `You felt ${joined(feelings.map((f) => f.toLowerCase()))}.`,
    reasons: "What made it hard",
    thought: "Your kinder thought",
  },

  edit: "Change what you wrote",
  closed: "This day is closed, so it’s here to read.",
  /** One line of their own words, on any day. The rest of the day stays. */
  takeOut: {
    button: "Take out a line",
    help: "Press the X next to a line. The rest of the day stays.",
    one: (line: string) => `Take out: ${line}`,
    done: "Done",
    taken: "Taken out.",
    putBack: "Put it back",
    back: "It’s back.",
  },
  remove: {
    button: "Delete this look-back",
    title: "Delete this look-back?",
    body: "What you wrote for this day will be gone for good. The seeds you got for it stay yours.",
    yes: "Delete it",
    no: "Keep it",
  },
  removed: "That look-back is deleted.",
};

/** Three names at most, the way they would stand in a sentence: "A lamp" becomes "a lamp". */
function names(things: string[]): string {
  const shown = things.slice(0, 3).map((thing) => inside(thing.trim()) || "something");
  return things.length > 3 ? `${shown.join(", ")} and more` : shown.join(", ");
}

/** A small word at the start loses its capital. Any other word could be somebody's name. */
const inside = (thing: string) =>
  thing.replace(/^(A|An|The|My|Our|Some|Two|Three|Four|Things|Old|New)\b/, (word) =>
    word.toLowerCase(),
  );

const joined = (words: string[]) =>
  words.length > 1 ? `${words.slice(0, -1).join(", ")} and ${words.at(-1)}` : (words[0] ?? "");

const NUMBERS = ["", "a", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const spelled = (minutes: number) =>
  `${NUMBERS[minutes] ?? minutes} ${minutes === 1 ? "minute" : "minutes"}`;
