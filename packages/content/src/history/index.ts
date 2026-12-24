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
      came: "A library book",
    },
  },

  /** In the margin, wherever a day is read. The things stand beside it, each on a line of its own. */
  cameIn: "In",
  wentOut: "Out",
  /** After three things, in a list of days. */
  more: "and more",
  /** Nothing in and nothing out, on the day's own page. */
  quiet: "Nothing came in or went out.",
  /** The same in the list. Days in a row share a line: "16 and 17", "two quiet days". */
  quietDay: "A quiet day",
  quietDays: (first: number, last: number) => ({
    dates: last - first === 1 ? `${first} and ${last}` : `${first} to ${last}`,
    said: `${NUMBERS[last - first + 1] ?? last - first + 1} quiet days`,
  }),
  /** A day they practiced on. In the person's own words, and it can be blank. */
  sorted: (minutes: number, area: string) =>
    `You sorted${minutes ? ` for ${minutes === 1 ? "a minute" : `${NUMBERS[minutes] ?? minutes} minutes`}` : ""}${area ? `: “${area}”` : ""}`,
  /** Things they wanted and left where they were: those with a name, and how many without. */
  leftThere: (names: string[], others: number) => {
    if (!names.length)
      return others === 1
        ? "You wanted something, and left it there."
        : "You wanted some things, and left them there.";
    const named = names.map((name) => `“${name}”`);
    return `You left ${joined(others ? [...named, "something else"] : named)} there.`;
  },

  /** Days that can still be written, in their place in the list. */
  open: {
    unfinished: "You started this one. Keep going?",
    halfChanged: "You started to change this. Keep going?",
    blank: "You can still write about this day.",
  },

  /** One day's page. */
  day: {
    hardest: "What was hardest",
    easier: "What was easier",
    /** `feelings` are the words from the look-back: "You felt tired and proud." */
    felt: (feelings: string[]) => `You felt ${joined(feelings.map((f) => f.toLowerCase()))}.`,
    reasons: "What made it hard",
    thought: "Your kinder thought",
  },

  /** Their own words, on any day. What came in and went out on a closed day stays to read. */
  edit: "Change what you wrote",
  /** While the day is open, that is the look-back itself. This is what they wrote after sorting. */
  editNotes: "Change your sorting notes",
  wrote: "What you wrote",
  /** One line of the day, on any day. The rest of it stays. */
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

/** A thing on a line of its own starts with a capital. "iPad" and "eBay" know better. */
export const onItsLine = (thing: string) =>
  /^\p{Ll}\p{Lu}/u.test(thing) ? thing : thing.charAt(0).toUpperCase() + thing.slice(1);

const joined = (words: string[]) =>
  words.length > 1 ? `${words.slice(0, -1).join(", ")} and ${words.at(-1)}` : (words[0] ?? "");

const NUMBERS = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
