/**
 * What got better at home, by day: a line each for the notebook. A room that works better than
 * before, the steps done for something on the safety list, a thing on it that is right now, and what
 * they did about a letter. Nothing here counts anything.
 */
import { list, safetyOf } from "../data";
import { journalDateFor } from "../time";
import type {
  Data,
  DateKey,
  Id,
  LetterFrom,
  LetterStepId,
  Ms,
  RoomUse,
  SafetyItem,
} from "../types";

export type SafetyNote = { on: DateKey; at: Ms } & (
  | { kind: "roomBetter"; roomId: Id; use: RoomUse }
  /** Steps in the words they saw, in the order they did them. */
  | { kind: "steps"; item: SafetyItem; steps: readonly string[] }
  | { kind: "right"; item: SafetyItem }
  | { kind: "letter"; from: LetterFrom; steps: readonly LetterStepId[] }
  | { kind: "letterSettled"; from: LetterFrom; passed: boolean }
);

function byDay<T extends { doneAt: Ms }>(done: readonly T[]): Map<DateKey, T[]> {
  const days = new Map<DateKey, T[]>();
  for (const d of done) {
    const on = journalDateFor(d.doneAt);
    days.set(on, [...(days.get(on) ?? []), d]);
  }
  return days;
}

/** All of them, oldest first. Each room, thing and letter has at most one line of a kind on a day. */
export function safetyNotes(data: Data): SafetyNote[] {
  const { fixedAt, stepsDone = {}, letters = [] } = safetyOf(data);
  const notes: SafetyNote[] = [];

  const before = new Map<Id, RoomUse>();
  for (const r of list(data, "roomRatings").sort((a, b) =>
    a.journalDate < b.journalDate ? -1 : 1,
  )) {
    const was = before.get(r.roomId);
    if (was !== undefined && r.use > was)
      notes.push({
        kind: "roomBetter",
        on: r.journalDate,
        at: r.createdAt,
        roomId: r.roomId,
        use: r.use,
      });
    before.set(r.roomId, r.use);
  }
  for (const [item, done] of Object.entries(stepsDone) as [
    SafetyItem,
    { text: string; doneAt: Ms }[],
  ][])
    for (const [on, steps] of byDay(done))
      notes.push({
        kind: "steps",
        on,
        at: steps[0]!.doneAt,
        item,
        steps: steps.map((s) => s.text),
      });
  for (const [item, at] of Object.entries(fixedAt) as [SafetyItem, Ms][])
    if (item !== "housing") notes.push({ kind: "right", on: journalDateFor(at), at, item });
  for (const { from, done, went, settledAt: at } of letters) {
    for (const [on, steps] of byDay(done))
      notes.push({
        kind: "letter",
        on,
        at: steps[0]!.doneAt,
        from,
        steps: steps.map((s) => s.step),
      });
    const passed = went?.at(-1)?.how === "passed";
    if (at) notes.push({ kind: "letterSettled", on: journalDateFor(at), at, from, passed });
  }
  return notes.sort((a, b) => a.at - b.at);
}
