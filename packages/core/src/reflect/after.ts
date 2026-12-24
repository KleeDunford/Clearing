/** What a look-back leads to, and what an earlier one gives back: words, a place to go, the list. */
import { list, put } from "../data";
import { hash } from "../random";
import { ownReframes } from "../reframes";
import { journalDateFor } from "../time";
import { lineFor } from "../today";
import type { Belief, Change, Data, DateKey, Feeling, Id, Ms } from "../types";
import type { ReflectionDraft } from "./join";

/** Which closing words fit. Every kind is as warm as the others, and none is better. */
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
  return r.wentOut.length || r.feelings.length || r.reframe || r.learned ? "usual" : "quiet";
}

/** The same before the kinder thought is written, so that its question stays while they answer. */
export const kindBeforeThought = (r: ReflectionDraft) => closingFor({ ...r, reframe: "" });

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

/**
 * One line for this evening, out of those that fit the kind of day it was. It is the one they have
 * gone longest without, so none comes back before every other line that would fit has been used: with
 * thirty lines for each kind of day, that is a month of evenings. It follows from the look-backs
 * before this one, never from chance, so it is the same line each time this day is opened.
 * `kindOf` is what the line goes by, for one that comes before the whole day is written. Blank for
 * a kind of day that has no lines.
 */
export function lineInTurn(
  data: Data,
  day: ReflectionDraft,
  linesFor: (kind: ReflectClosing) => readonly string[],
  kindOf: (day: ReflectionDraft) => ReflectClosing = closingFor,
): string {
  const kinds = Object.keys(data.reflections)
    .filter((date) => date < day.id)
    .sort()
    .map((date) => kindOf(data.reflections[date]!));
  const mixed = new Map<ReflectClosing, readonly string[]>();
  /** In an order of its own, so the lines that were written next to each other don't come so. */
  const inOrder = (kind: ReflectClosing) => {
    const lines =
      mixed.get(kind) ??
      linesFor(kind)
        .map((line) => ({ line, at: hash(line) }))
        .sort((a, b) => a.at - b.at)
        .map(({ line }) => line);
    mixed.set(kind, lines);
    return lines;
  };
  const used = new Map<string, number>();
  const usedOn = (line: string) => used.get(line) ?? -1;
  let chosen = "";
  [...kinds, kindOf(day)].forEach((kind, evening) => {
    const [first = "", ...rest] = inOrder(kind);
    chosen = rest.reduce((best, line) => (usedOn(line) < usedOn(best) ? line : best), first);
    used.set(chosen, evening);
  });
  return chosen;
}

/* --------------------------------------------------------- their own words again */

export interface PastThought {
  text: string;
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
            ...{ text: r.reframe, on: r.id, belief: null, notAgain: false },
            from: { collection: "reflections", id: r.id },
          },
        ]
      : [],
  );
  const notebook = ownReframes(data).map((w): KeptThought => ({
    ...{ text: w.text, on: journalDateFor(w.createdAt), belief: w.belief },
    notAgain: !!w.notAgain,
    from: { collection: "ownWords", id: w.id },
  }));
  return [...notebook, ...evenings].sort((a, b) => (a.on < b.on ? 1 : a.on > b.on ? -1 : 0));
}

/** One of those from another day, a different one each evening, as far as there are any. */
export function pastThought(data: Data, date: DateKey): PastThought | null {
  const notes = keptThoughts(data)
    .filter((note) => !note.notAgain && note.on !== date)
    .map(({ text, on, from }): PastThought => ({ text, on, from }));
  const [first, ...rest] = notes;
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
