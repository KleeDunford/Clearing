/** What a look-back leads to, and what an earlier one gives back: words, a place to go, the list. */
import { list, put } from "../data";
import { hash } from "../random";
import { ownReframes } from "../reframes";
import { addDays, journalDateFor } from "../time";
import { lineFor } from "../today";
import type { Belief, Change, Data, DateKey, Feeling, Id, Ms } from "../types";
import type { ReflectionDraft } from "./join";

/**
 * What kind of day it was, for what is asked about it. Every kind is as warm as the others, and none
 * is better. Only a hard one is answered: the others have their page, and nothing is added to it.
 */
export type ReflectClosing = "hard" | "cameIn" | "practice" | "quiet" | "usual";

const HEAVY: readonly Feeling[] = ["sad", "angry", "ashamed", "lonely", "anxious", "overwhelmed"];
/** In what order to offer them after a hard day. "Calm" and "Proud" first would not have listened. */
export const FEELINGS_AFTER_A_HARD_DAY: readonly Feeling[] = [
  ...HEAVY,
  ...(["tired", "irritated", "bored", "calm", "hopeful", "proud"] as const),
];
const heavyFeelings = (r: ReflectionDraft) => r.feelings.filter((f) => HEAVY.includes(f)).length;

export function closingFor(r: ReflectionDraft): ReflectClosing {
  if ((r.dayRating !== null && r.dayRating <= 2) || (r.dayRating === null && heavyFeelings(r) > 1))
    return "hard";
  if (r.cameIn.length) return "cameIn";
  // What somebody else took was no decision of theirs, and nothing they practiced.
  if (
    r.wentOut.some(({ way }) => way !== "others") ||
    r.sortIds.length ||
    r.pauseIds.length ||
    r.urgesRidden
  )
    return "practice";
  const more = r.wentOut.length || r.arrived?.length || r.feelings.length;
  return more || r.reframe || r.learned ? "usual" : "quiet";
}

/**
 * Whether to offer them somebody to talk to at the end: after both hard kinds of day, and after a
 * middling one that felt heavy. People say "a bit hard" out of pride. It goes by what they picked
 * and never by what they wrote.
 */
export function mayWantToTalk(r: ReflectionDraft): boolean {
  if (r.dayRating !== null && r.dayRating <= 2) return true;
  return heavyFeelings(r) > 1 && (r.dayRating ?? 1) <= 3;
}

/* ---------------------------------------------------------- words in their turn */

/** An order of its own for the lines, so that those written next to each other don't come so. */
const places = new Map<string, number>();
const placeOf = (line: string) => {
  const place = places.get(line) ?? hash(line);
  places.set(line, place);
  return place;
};

/**
 * One line for this evening, out of those that are true of the day. It is the one they have gone
 * longest without, so none comes back before every other line that would fit has been used. It
 * follows from the look-backs before this one, never from chance, so it is the same line each time
 * this day is opened. `linesFor` is asked about each of those days too. Blank for a day that has none.
 */
export function lineInTurn(
  data: Data,
  day: ReflectionDraft,
  linesFor: (day: ReflectionDraft) => readonly string[],
): string {
  const before = Object.keys(data.reflections)
    .filter((date) => date < day.id)
    .sort()
    .map((date) => data.reflections[date]!);
  const used = new Map<string, number>();
  const usedOn = (line: string) => used.get(line) ?? -1;
  let chosen = "";
  [...before, day].forEach((one, evening) => {
    chosen = "";
    for (const line of linesFor(one)) {
      const sooner = usedOn(line) - usedOn(chosen) || placeOf(line) - placeOf(chosen);
      if (!chosen || sooner < 0) chosen = line;
    }
    if (chosen) used.set(chosen, evening);
  });
  return chosen;
}

/* --------------------------------------------------------- their own words again */

export interface PastThought {
  text: string;
  /** What it was the answer to. Blank for a thought they wrote by itself. */
  question: string;
  on: DateKey;
  /** Where it is kept, for `dontShowAgain`. */
  from: { collection: "reflections" | "ownWords"; id: Id };
}

/** A thought they kept to read again: from an evening, or put in the notebook. */
export interface KeptThought extends PastThought {
  /** What it helps with, for one from the notebook. */
  belief: Belief | null;
  /** They asked not to be shown it. It stays in the notebook. */
  notAgain: boolean;
}

/**
 * Everything they chose to keep in their own words, newest first: the notebook's page. A thought
 * they wrote of an evening and didn't keep isn't here. People are cruelest to themselves in a box
 * like that one.
 */
export function keptThoughts(data: Data): KeptThought[] {
  const evenings = list(data, "reflections").flatMap((r): KeptThought[] =>
    r.keepThought && r.reframe
      ? [
          {
            ...{ text: r.reframe, question: r.question ?? "", on: r.id },
            ...{ belief: null, notAgain: false },
            from: { collection: "reflections", id: r.id },
          },
        ]
      : [],
  );
  const notebook = ownReframes(data).map((w): KeptThought => ({
    ...{ text: w.text, question: "", on: journalDateFor(w.createdAt), belief: w.belief },
    notAgain: !!w.notAgain,
    from: { collection: "ownWords", id: w.id },
  }));
  return [...notebook, ...evenings].sort((a, b) => (a.on < b.on ? 1 : a.on > b.on ? -1 : 0));
}

/** Guesses (P11). What was written this week is no surprise, and the same one twice is a slogan. */
const NOT_BEFORE_DAYS = 7;
const NOT_AGAIN_DAYS = 30;

/** One name for a thought, for `Reflection.thoughtShown`. */
export const thoughtKey = ({ from }: Pick<PastThought, "from">): string =>
  `${from.collection}:${from.id}`;

/**
 * One of those from another day, a different one each evening. Null when there is none that is more
 * than a week old and hasn't been shown for a month.
 */
export function pastThought(data: Data, date: DateKey): PastThought | null {
  const since = addDays(date, -NOT_AGAIN_DAYS);
  const shown = new Set(
    list(data, "reflections").flatMap((r) =>
      r.id >= since && r.id < date && r.thoughtShown ? [r.thoughtShown] : [],
    ),
  );
  const [first, ...rest] = keptThoughts(data)
    .filter((t) => !t.notAgain && t.on <= addDays(date, -NOT_BEFORE_DAYS))
    .filter((t) => !shown.has(thoughtKey(t)))
    .map(({ text, question, on, from }): PastThought => ({ text, question, on, from }));
  return first ? lineFor([first, ...rest], date) : null;
}

/** "Don't show me this again". The words stay where they were written. */
export function dontShowAgain(data: Data, { from }: PastThought, now: Ms): Change[] {
  if (from.collection === "ownWords") {
    const words = data.ownWords[from.id];
    return words ? [put("ownWords", { ...words, notAgain: true, updatedAt: now })] : [];
  }
  const day = data.reflections[from.id];
  return day ? [put("reflections", { ...day, keepThought: false, updatedAt: now })] : [];
}

/** Takes "Don't show me this again" back, wherever they said it. */
export function showAgain(data: Data, { from }: Pick<PastThought, "from">, now: Ms): Change[] {
  if (from.collection === "ownWords") {
    const words = data.ownWords[from.id];
    if (!words?.notAgain) return [];
    const { notAgain: _, ...rest } = words;
    return [put("ownWords", { ...rest, updatedAt: now })];
  }
  const day = data.reflections[from.id];
  return day && !day.keepThought
    ? [put("reflections", { ...day, keepThought: true, updatedAt: now })]
    : [];
}
