/**
 * Words for a letter about their home, or an inspection (E17). The facts are in
 * docs/research/safety-sources.md, under "A letter about your home"; change both together.
 *
 * Somebody opens this page frightened. The first thing it says is that they can ask for more time.
 * It never counts the days, and it never says what a condition is called: that is in Help, for those
 * who look for it.
 */
import { formatDate } from "@clearing/core";
import type { DateKey, Letter, LetterFrom, LetterStepId, LetterWent } from "@clearing/core";

const court = (from: LetterFrom) => from === "court";
const what = (from: LetterFrom) => (court(from) ? "Court" : "Inspection");

/** The one name of the way in: a row in Help, in All tools, on the safety list and in the welcome. */
const TITLE = "I have a letter, or an inspection";

interface Step {
  /** The thing to do, and what helps with it. */
  do: string;
  how: string;
  /** What the app can do for it: a page it opens, or without `link` something on the letter's own page. */
  button?: string;
  link?: string;
}

/** What can go on the note as clear already, each as it stands in the middle of a line. */
const CLEAR = {
  exits: "two ways out open all the way",
  paths: "the paths to the bathroom and the front door are clear",
  stove: "the stove is clear",
} as const;
export type ClearAlready = keyof typeof CLEAR;

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
/** "a", "a and b", "a, b and c". */
const joined = (parts: readonly string[]) =>
  parts.length < 2
    ? (parts[0] ?? "")
    : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;

const DAY = (day: DateKey) => formatDate(day);

export const letterWords = {
  title: TITLE,
  /** Under the title, where it is a row. */
  row: "What to do first, and who can help",
  /** The name of the page once there is a letter, and of its place on the safety list. */
  name: "A letter about your home",
  /** When they said on the list that there is one, and nothing more is known. */
  start: "Say who it’s from, and what comes first will stand here.",

  /** The two questions, together on one page. */
  ask: {
    from: "Who is it from?",
    who: {
      landlord: "My landlord or the park",
      city: "The city or the county",
      court: "A court",
      unsure: "I’m not sure",
    } satisfies Record<LetterFrom, string>,
    day: "Is there a day in it?",
    dayHelp: "The day of the inspection or the hearing, not the date at the top of the letter.",
    yes: "Yes",
    no: "No",
    pick: "Which day?",
    save: "Save",
    needs: "First pick who it’s from.",
    needsDay: "First pick the day.",
    /** For somebody whose list says that there may be one. */
    none: "There’s no letter after all",
  },

  /** On the letter's page, before anything there is to do. */
  first: "You can ask for more time.",
  /** Its day: on its page, and under the greeting on Today until it has passed. */
  day: (from: LetterFrom, day: DateKey, today: DateKey) =>
    day === today ? `${what(from)} today` : `${what(from)} on ${DAY(day)}`,
  noDay: "No day yet",
  names: (about: string) => `It names: ${about}`,

  step: {
    at: (at: number, of: number) => `Step ${at} of ${of}`,
    all: (steps: number) => `All ${steps} steps`,
    /** With no step left. The day is still there, and so is the safety list. */
    done: "You’ve done every step for the letter.",
  },
  steps(letter: Pick<Letter, "from" | "day">): Record<LetterStepId, Step> {
    const { from, day } = letter;
    return {
      who: {
        do: "Look at the top of the letter for a name.",
        how: "It can be your landlord, a city or county office, or a court.",
        button: "Choose who it’s from",
      },
      call: {
        do: "Call the number on the letter.",
        how: day
          ? "Ask what has to be right by that day, and ask for more time if you need it."
          : "Ask what has to be right and by when, and ask for more time if you need it.",
      },
      clerk: {
        do: "Call the court clerk.",
        how: "The number is on the paper. Ask how long you have to answer, and if there is a court date.",
      },
      legal:
        from === "unsure"
          ? {
              do: "Ask someone to read it with you.",
              how: "A housing counselor can tell you what it means. It’s often free.",
            }
          : {
              do: "Ask for free legal help.",
              how: day
                ? "Tell them the court date first. You may qualify for free help."
                : "Tell them it’s from a court. You may qualify for free help.",
            },
      note: {
        do: "Answer it with a short note.",
        how: "A few plain lines are enough. Keep a copy or a photo of what you send.",
        button: "Write the note",
        link: "/share?say=letter",
      },
      answer: {
        do: "Answer the court in time, even if your home isn’t ready.",
        how: "If you don’t answer, the court may decide without you. Keep a copy of what you send.",
      },
      names: {
        do: "Write down what the letter names.",
        how: "Often it is a door, a path or the stove. Start with one of them.",
        button: "Write it down",
      },
      someone: court(from)
        ? {
            do: "Ask someone to go with you.",
            how: "You don’t have to do the talking alone.",
            button: "Write to someone",
            link: "/share?say=letterCompany",
          }
        : {
            do: "Ask someone to be there that day.",
            how: "It’s easier to open the door with someone beside you.",
            button: "Write to someone",
            link: "/share?say=letterCompany",
          },
      list: {
        do: "Have your safety list ready to show.",
        how: "It says what is right at home, and since when.",
        button: "See what it says",
        link: "/safety/send",
      },
    };
  },
  /** The field for what it names. */
  about: {
    title: "What does the letter name?",
    help: "Such as the front door, the hall or the stove.",
    save: "Save",
  },

  /** Folded away under the step. */
  time: {
    title: "If you need more time",
    body: [
      "Ask in writing, and keep a copy or a photo of what you send.",
      "If a health condition makes this hard, the law may give you the right to ask for more time. In the US, that can be true even after an eviction has started.",
    ],
  },
  who: "Who can help with a letter",
  /** The way to the safety list, once the letter has no step left. */
  list: "Open my safety list",

  /** The day after, once. */
  went: {
    title: (from: LetterFrom, day: DateKey) =>
      court(from)
        ? `Your court date was ${DAY(day)}. How did it go?`
        : `The inspection was on ${DAY(day)}. How did it go?`,
    options: (from: LetterFrom): { value: LetterWent; label: string }[] => [
      { value: "passed", label: court(from) ? "It’s settled" : "It passed" },
      { value: "back", label: court(from) ? "There’s another day" : "They’re coming back" },
      { value: "else", label: "Something else" },
    ],
    save: "Save",
    skip: "Skip",
    /** On its page then. */
    said: {
      back: "Put in the new day when you know it.",
      else: "It stays here until it’s settled. There are people who can help with what comes next.",
    } satisfies Record<Exclude<LetterWent, "passed">, string>,
  },
  /** When it is behind them. */
  settled: {
    title: (from: LetterFrom, passed: boolean) =>
      passed && !court(from) ? "The inspection passed" : "The letter is settled",
    another: "I have a new letter",
    kept: "It’s behind you.",
    done: "Back to my list",
  },

  addDay: "Add the day",
  newDay: "Add the new day",
  change: "Change the letter",
  settle: "It’s settled",
  remove: "Remove this letter",
  removeSure: {
    title: "Remove this letter?",
    body: "Its day and what you’ve done about it go too.",
    yes: "Remove it",
    no: "Keep it",
  },

  /** The note, theirs to change before it goes. `clear` is what they said is right by now. */
  note({ from, day }: Pick<Letter, "from" | "day">, clear: readonly ClearAlready[]): string {
    const about = day ? `the ${court(from) ? "hearing" : "inspection"} on ${DAY(day)}` : "my home";
    return [
      `I got your letter about ${about}.`,
      "I’m working on it.",
      clear.length ? `${capital(joined(clear.map((item) => CLEAR[item])))}.` : "",
      day ? "Could we talk about that day?" : "Could we talk about how much time I have?",
    ]
      .filter(Boolean)
      .join("\n");
  },
  /** To someone they trust, about that day. */
  company: ({ from, day }: Pick<Letter, "from" | "day">): string =>
    court(from)
      ? `I have a court date${day ? ` on ${DAY(day)}` : ""}. Could you come with me? You wouldn’t have to do anything.`
      : `There’s an inspection at my home${day ? ` on ${DAY(day)}` : ""}. Could you be here with me? You wouldn’t have to do anything.`,
};
