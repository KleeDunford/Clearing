/**
 * The Maybe box (S7): "not sure yet" things go in a real box with a date. On the date the app asks
 * once whether anything was needed from it. Whatever the answer, it is the person's own evidence.
 */
import { list, put, remove } from "../data";
import { addDays, isDateKey, journalDateFor } from "../time";
import type { Change, Data, DateKey, Id, MaybeBox, Ms } from "../types";

export * from "./look";

/** Long enough to find out, short enough to remember. A guess, and always adjustable. */
export const MAYBE_DAYS = 30;
export const maybeRevisitDate = (today: DateKey, days = MAYBE_DAYS): DateKey =>
  addDays(today, days);

/** A day to be asked on has to be a real one, after today. For every "Pick a day" (Pause, too). */
export const canAskOn = (date: DateKey | null, today: DateKey): date is DateKey =>
  isDateKey(date) && date > today;

export interface NewMaybeBox {
  /** From `makeId`. Creating a box again with the same id edits it: what is left out stays. */
  id: Id;
  label: string;
  where?: string;
  revisitOn?: DateKey;
  sortId?: Id | null;
}

export function createMaybeBox(data: Data, input: NewMaybeBox, now: Ms): Change[] {
  const before = data.maybeBoxes[input.id];
  const journalDate = before?.journalDate ?? journalDateFor(now);
  const box: MaybeBox = {
    neededAnything: null,
    outcome: null,
    revisitedAt: null,
    note: "",
    ...before,
    id: input.id,
    createdAt: before?.createdAt ?? now,
    updatedAt: now,
    journalDate,
    label: input.label.trim(),
    where: input.where?.trim() ?? before?.where ?? "",
    revisitOn: input.revisitOn ?? before?.revisitOn ?? maybeRevisitDate(journalDate),
    sortId: input.sortId ?? before?.sortId ?? null,
  };
  return [put("maybeBoxes", box)];
}

/** Still waiting for an answer. */
export const isOpenBox = (box: MaybeBox): boolean =>
  box.outcome === null || box.outcome === "waitMore";
/** Still waiting, and its day has come. */
export const isDueBox = (box: MaybeBox, today: DateKey): boolean =>
  isOpenBox(box) && box.revisitOn <= today;

/** Boxes still waiting, the next to come up first. */
export function openMaybeBoxes(data: Data): MaybeBox[] {
  return list(data, "maybeBoxes")
    .filter(isOpenBox)
    .sort((a, b) => (a.revisitOn < b.revisitOn ? -1 : a.revisitOn > b.revisitOn ? 1 : 0));
}
export function dueMaybeBoxes(data: Data, today: DateKey): MaybeBox[] {
  return openMaybeBoxes(data).filter((b) => isDueBox(b, today));
}
/** Boxes that have been decided, latest first. */
export function closedMaybeBoxes(data: Data): MaybeBox[] {
  return list(data, "maybeBoxes")
    .filter((b) => !isOpenBox(b))
    .sort((a, b) => (b.revisitedAt ?? 0) - (a.revisitedAt ?? 0));
}

export interface MaybeAnswer {
  /** Did they need anything from it? */
  needed: boolean;
  next: "letGo" | "keptSome" | "waitMore";
  /** For "waitMore". Another 30 days unless they pick a date. */
  revisitOn?: DateKey;
  note?: string;
}

export function revisitMaybeBox(data: Data, id: Id, answer: MaybeAnswer, now: Ms): Change[] {
  const box = data.maybeBoxes[id];
  if (!box) return [];
  const wait = answer.next === "waitMore";
  // Someone who used something from it at an earlier look is never told they needed nothing.
  const neededBefore = box.outcome === "waitMore" && box.neededAnything === true;
  return [
    put("maybeBoxes", {
      ...box,
      updatedAt: now,
      revisitedAt: now,
      neededAnything: answer.needed || neededBefore,
      outcome: answer.next,
      revisitOn: wait ? (answer.revisitOn ?? maybeRevisitDate(journalDateFor(now))) : box.revisitOn,
      note: answer.note?.trim() ?? box.note,
    }),
  ];
}

/**
 * Takes out a box made by mistake. The session it came from keeps its own record: nothing about
 * the practice, or what it earned, changes.
 */
export const deleteMaybeBox = (data: Data, id: Id): Change[] =>
  data.maybeBoxes[id] ? [remove("maybeBoxes", id)] : [];
