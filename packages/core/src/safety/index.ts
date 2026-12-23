/**
 * The safety check (S9, X1). Safety comes before every other goal (F15). Nothing here blocks
 * anything: it puts problems first and says when to offer Help.
 */
import { checkInWorry } from "../check-in";
import { patchMain, safetyOf } from "../data";
import type { Change, Data, Ms, SafetyAnswer, SafetyItem } from "../types";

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

/** Saves one answer. Going from a problem to fine is a fix, and keeps its date. */
export function answerSafety(
  data: Data,
  item: SafetyItem,
  answer: SafetyAnswer,
  now: Ms,
): Change[] {
  const { answers, fixedAt } = safetyOf(data);
  const { [item]: fixedBefore, ...others } = fixedAt;
  const fixed = answer !== "ok" ? undefined : answers[item] === "problem" ? now : fixedBefore;
  return [
    patchMain(
      data,
      "safety",
      {
        answers: { ...answers, [item]: answer },
        fixedAt: fixed === undefined ? others : { ...others, [item]: fixed },
      },
      now,
    ),
  ];
}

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
