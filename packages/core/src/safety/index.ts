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

export * from "./letter";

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
 * Saves one answer, whoever asks: the list, the welcome or a lesson. Going from a problem to fine is
 * a fix, and keeps its date. When something that was fine becomes a problem, its first steps start
 * again. An answer taken back on the same day was a slip, and loses them nothing.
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
  const sameDay = !!fixedBefore && journalDateFor(fixedBefore) === journalDateFor(now);
  const again = answer === "problem" && answers[item] === "ok" && !sameDay;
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

/* ------------------------------------------------------------- in a lesson */

/** What an answer in a lesson says about something on this list. The others say nothing. */
const SAID: Record<string, { item: SafetyItem; says: Record<string, SafetyAnswer> }> = {
  "safety.paths": { item: "paths", says: { clear: "ok", tight: "unsure", blocked: "problem" } },
  "safety.alarms": { item: "alarms", says: { work: "ok", reach: "unsure", silent: "problem" } },
};

/**
 * Saves what they said about it in a lesson, as if they had said it on the list: there is one answer,
 * and the last one counts. `savesTo` is what the question in the lesson is for. An answer such as
 * "I'd rather not say" leaves the list as it is.
 */
export function sayInLesson(data: Data, savesTo: string, said: string, now: Ms): Change[] {
  const { item, says } = SAID[savesTo] ?? {};
  const answer = says?.[said];
  if (!item || !answer || answer === safetyOf(data).answers[item]) return [];
  return answerSafety(data, item, answer, now);
}

/**
 * The answer a lesson shows as theirs: what they said there, while the list still says the same, and
 * otherwise what the list says now. "" when the list has "I'm not sure": the lesson would put it
 * another way, and those are words they never said. Null when nobody has asked them yet.
 */
export function saidInLesson(data: Data, savesTo: string, said = ""): string | null {
  const { item, says = {} } = SAID[savesTo] ?? {};
  const now = item && safetyOf(data).answers[item];
  if (!now) return null;
  if (says[said] === now) return said;
  if (now === "unsure") return says[said] ? "" : said;
  return Object.keys(says).find((value) => says[value] === now) ?? null;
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

export interface SafetyStepNow {
  text: string;
  /** "Step 2 of 5". */
  at: number;
  of: number;
}

/** The step they are on: the first that is still to do. Null when they have done them all. */
export function safetyStepNow(
  data: Data,
  item: SafetyItem,
  steps: readonly string[],
): SafetyStepNow | null {
  const [text] = safetyStepsLeft(data, item, steps);
  return text === undefined ? null : { text, at: steps.indexOf(text) + 1, of: steps.length };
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
