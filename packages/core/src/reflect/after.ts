/** What a look-back leads to, and what an earlier one gives back: words, a place to go, the list. */
import { list, put } from "../data";
import { hash } from "../random";
import { ownReframes } from "../reframes";
import { journalDateFor } from "../time";
import { lineFor } from "../today";
import type { Change, Data, DateKey, Id, Ms, Reflection } from "../types";
import type { ReflectionDraft } from "./join";

/** Which closing words fit. Every kind is as warm as the others, and none is better. */
export type ReflectClosing = "hard" | "cameIn" | "practice" | "quiet" | "usual";

const HEAVY = ["sad", "overwhelmed", "anxious", "lonely"];
const heavyFeelings = (r: ReflectionDraft) => r.feelings.filter((f) => HEAVY.includes(f)).length;

export function closingFor(r: ReflectionDraft): ReflectClosing {
  if ((r.dayRating !== null && r.dayRating <= 2) || (r.dayRating === null && heavyFeelings(r) > 1))
    return "hard";
  if (r.cameIn.length) return "cameIn";
  if (r.wentOut.length || r.sortIds.length || r.pauseIds.length || r.urgesRidden) return "practice";
  return r.feelings.length || r.reframe || r.learned ? "usual" : "quiet";
}

/** The same before the kinder thought is written, so that its question stays while they answer. */
export const kindBeforeThought = (r: ReflectionDraft) => closingFor({ ...r, reframe: "" });

/** One thing to go on to, and it can always be left for another day. */
export type FollowOn = { kind: "help" | "reframes" | "glade"; route: string };

export function followOn(r: ReflectionDraft): FollowOn {
  if (r.dayRating === 1 || (heavyFeelings(r) > 1 && (r.dayRating ?? 1) <= 3))
    return { kind: "help", route: "/help?need=talk" };
  // One kind thought about the day, at once. Nothing to pick first.
  if (r.cameIn.length || r.beliefs.length || closingFor(r) === "hard")
    return { kind: "reframes", route: "/reframes?from=reflect" };
  return { kind: "glade", route: "/glade" };
}

/* ---------------------------------------------------------- words in their turn */

/**
 * One line for this evening, out of those that fit the kind of day it was. It is the one they have
 * gone longest without, so none comes back before every other line that would fit has been used: with
 * thirty lines for each kind of day, that is a month of evenings. It follows from the look-backs
 * before this one, never from chance, so it is the same line each time this day is opened.
 * `kindOf` is what the line goes by, for one that comes before the whole day is written.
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

/**
 * Something they wrote on another day and chose to keep for reading again, or put in their notebook.
 * A different one each evening, as far as there are any. What was written and not kept never comes
 * back by itself: people are cruelest to themselves in a box like that one.
 */
export function pastThought(data: Data, date: DateKey): PastThought | null {
  const notes = [
    ...list(data, "reflections")
      .filter((r) => r.keepThought)
      .map((r) => ({ text: r.reframe, on: r.id, from: { collection: "reflections", id: r.id } })),
    ...ownReframes(data)
      .filter((w) => !w.notAgain)
      .map((w) => ({
        text: w.text,
        on: journalDateFor(w.createdAt),
        from: { collection: "ownWords", id: w.id },
      })),
  ].filter((note) => note.text && note.on !== date) as PastThought[];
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

/** Every look-back, newest month first and newest day first. `month` is "YYYY-MM". */
export function reflectionsByMonth(data: Data): { month: string; days: Reflection[] }[] {
  const months: { month: string; days: Reflection[] }[] = [];
  for (const id of Object.keys(data.reflections).sort().reverse()) {
    const month = id.slice(0, 7);
    if (months.at(-1)?.month !== month) months.push({ month, days: [] });
    months.at(-1)!.days.push(data.reflections[id]!);
  }
  return months;
}
