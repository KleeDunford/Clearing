/**
 * The safety step on Today. While something they named could block a way out, cause a fall or start
 * a fire, it has a place of its own there, evenings too, until it is fixed (X1). It asks for one
 * small step, and "not today" is always an answer.
 */
import { patchMain, safetyOf } from "../data";
import { URGENT } from "../roadmap/habits";
import { finishSteps, reopenSteps } from "../rooms";
import { safetySteps } from "../safety";
import { journalDateFor } from "../time";
import type { Change, Data, DateKey, Ms, SafetyItem } from "../types";

/** The first pressing problem, or null: when there is none, or for the rest of a "not today". */
export function safetyOnToday(data: Data, today: DateKey): SafetyItem | null {
  if (safetyOf(data).notToday === today) return null;
  const open = safetySteps(data).filter((s) => s.state === "problem");
  return open.find((s) => URGENT.includes(s.item))?.item ?? null;
}

/** "Not today." It is back tomorrow, and nothing says that it waited. */
export const leaveSafetyToday = (data: Data, now: Ms): Change[] => [
  patchMain(data, "safety", { notToday: journalDateFor(now) }, now),
];

/** The first of the steps for a problem that they haven't done. `steps` are its words, in order. */
export function nextSafetyStep(
  data: Data,
  item: SafetyItem,
  steps: readonly string[],
): string | null {
  const done = safetyOf(data).stepsDone?.[item] ?? [];
  return steps.find((step) => !done.some((s) => s.text === step)) ?? null;
}

/**
 * One step done, or not after all. The next one takes its place, here and on its own page. Where
 * the same step waits on a room's list, it is ticked off there too, and back.
 */
export function markSafetyStep(
  data: Data,
  item: SafetyItem,
  text: string,
  done: boolean,
  now: Ms,
): Change[] {
  const { stepsDone = {} } = safetyOf(data);
  const before = stepsDone[item] ?? [];
  const was = before.find((s) => s.text === text);
  if (!!was === done) return [];
  const steps = done ? [...before, { text, doneAt: now }] : before.filter((s) => s !== was);
  return [
    patchMain(data, "safety", { stepsDone: { ...stepsDone, [item]: steps } }, now),
    ...(was ? reopenSteps(data, [text], was.doneAt, now) : finishSteps(data, [text], now)),
  ];
}
