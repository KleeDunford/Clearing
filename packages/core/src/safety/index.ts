/**
 * The safety check (S9, X1). Safety comes before every other goal (F15). Nothing here blocks
 * anything: it puts problems first and says when to offer Help.
 */
import { checkInWorry } from "../check-in";
import { patchMain, safetyOf } from "../data";
import { URGENT } from "../roadmap/habits";
import { finishSteps, reopenSteps } from "../rooms";
import { journalDateFor } from "../time";
import type { Change, Data, DateKey, Ms, Safety, SafetyAnswer, SafetyItem } from "../types";

/** The order they are asked in, and the order problems are listed in: fire and ways out first. */
export const SAFETY_ITEMS: readonly SafetyItem[] = [
  "exits",
  "paths",
  "heaters",
  "stove",
  "alarms",
  "outlets",
  "stairs",
  "water",
  "bathroom",
  "bed",
  "housing",
];

/**
 * Saves one answer. Going from a problem to fine is a fix, and keeps its date. When something that
 * was fine becomes a problem, its first steps start again.
 */
export function answerSafety(
  data: Data,
  item: SafetyItem,
  answer: SafetyAnswer,
  now: Ms,
): Change[] {
  const { answers, fixedAt, stepsDone } = safetyOf(data);
  const { [item]: fixedBefore, ...others } = fixedAt;
  const fixed = answer !== "ok" ? undefined : answers[item] === "problem" ? now : fixedBefore;
  const again = answer === "problem" && (answers[item] === "ok" || answers[item] === "na");
  return [
    patchMain(
      data,
      "safety",
      {
        answers: { ...answers, [item]: answer },
        fixedAt: fixed === undefined ? others : { ...others, [item]: fixed },
        ...(again && stepsDone ? { stepsDone: { ...stepsDone, [item]: [] } } : null),
      },
      now,
    ),
  ];
}

/** Takes a fix back, a tap by accident. The steps they had done for it stay done. */
export function notFixedYet(data: Data, item: SafetyItem, now: Ms): Change[] {
  const { answers, fixedAt } = safetyOf(data);
  if (!fixedAt[item]) return [];
  const { [item]: _fixed, ...others } = fixedAt;
  return [
    patchMain(data, "safety", { answers: { ...answers, [item]: "problem" }, fixedAt: others }, now),
  ];
}

/* ----------------------------------------------------------- the first steps */

const doneFor = (data: Data, item: SafetyItem) => safetyOf(data).stepsDone?.[item] ?? [];
const saveDone = (
  data: Data,
  item: SafetyItem,
  done: NonNullable<NonNullable<Safety["stepsDone"]>[SafetyItem]>,
  now: Ms,
) => patchMain(data, "safety", { stepsDone: { ...safetyOf(data).stepsDone, [item]: done } }, now);

/** Which of the first steps for a problem are still to do. `steps` are its words, in order. */
export function safetyStepsLeft(
  data: Data,
  item: SafetyItem,
  steps: readonly string[],
): readonly string[] {
  const done = new Set(doneFor(data, item).map((s) => s.text));
  return steps.filter((step) => !done.has(step));
}

/** One step done. Where the same step waits on a room's list, it is ticked off there too. */
export function doSafetyStep(data: Data, item: SafetyItem, text: string, now: Ms): Change[] {
  const done = doneFor(data, item);
  if (done.some((s) => s.text === text)) return finishSteps(data, [text], now);
  return [
    saveDone(data, item, [...done, { text, doneAt: now }], now),
    ...finishSteps(data, [text], now),
  ];
}

/** Takes that back, and only the ticks it made in the rooms. */
export function undoSafetyStep(data: Data, item: SafetyItem, text: string, now: Ms): Change[] {
  const done = doneFor(data, item);
  const step = done.find((s) => s.text === text);
  if (!step) return [];
  return [
    saveDone(
      data,
      item,
      done.filter((s) => s !== step),
      now,
    ),
    ...reopenSteps(data, [text], step.doneAt, now),
  ];
}

/**
 * What keeps its place on Today until it is fixed: the first thing they named that could block a
 * way out, cause a fall or start a fire. Null when there is none, and for the rest of a day on which
 * they said "not today".
 */
export function safetyForToday(data: Data, today: DateKey): SafetyItem | null {
  if (safetyOf(data).notToday === today) return null;
  const open = safetySteps(data).filter((s) => s.state === "problem");
  return open.find((s) => URGENT.includes(s.item))?.item ?? null;
}

/** "Not today." It is back tomorrow, and nothing says that it waited. */
export const safetyNotToday = (data: Data, now: Ms): Change[] => [
  patchMain(data, "safety", { notToday: journalDateFor(now) }, now),
];

export type SafetyState = "problem" | "unsure" | "unanswered" | "fixed" | "ok" | "na";
const STATES: SafetyState[] = ["problem", "unsure", "unanswered", "fixed", "ok", "na"];

export interface SafetyStep {
  item: SafetyItem;
  state: SafetyState;
}

/** Every item with where it stands: problems, then not sure, then not asked yet, then the rest. */
export function safetySteps(data: Data): SafetyStep[] {
  const { answers, fixedAt } = safetyOf(data);
  const steps = SAFETY_ITEMS.map((item): SafetyStep => {
    const answer = answers[item] ?? "unanswered";
    return { item, state: answer === "ok" && fixedAt[item] ? "fixed" : answer };
  });
  return steps.sort((a, b) => STATES.indexOf(a.state) - STATES.indexOf(b.state));
}

const SUPPORT_ITEMS = [
  "exits",
  "heaters",
  "stove",
  "alarms",
  "outlets",
  "water",
  "bathroom",
  "housing",
] as const satisfies readonly SafetyItem[];

export type SupportReason = (typeof SUPPORT_ITEMS)[number] | "distress" | "life";

/**
 * Why a screen could offer Help, most pressing first. Empty when there is no reason to. An offer
 * and nothing more: the person can always carry on (X2, X3).
 */
export function supportNeeded(data: Data): SupportReason[] {
  const { answers } = safetyOf(data);
  return [...SUPPORT_ITEMS.filter((item) => answers[item] === "problem"), ...checkInWorry(data)];
}
