import { safetyWords } from "@clearing/content/safety";
import { safetyStepNow } from "@clearing/core";
import type { Data, SafetyItem } from "@clearing/core";

/** The step they are on for something on the list, and its place. Null after the last. */
export const stepNow = (data: Data, item: SafetyItem) =>
  safetyStepNow(data, item, safetyWords.items[item].fixes);

/** What to do, and what helps with it: the first sentence of a step, and the rest. */
export function inTwo(step: string): [string, string] {
  const end = step.indexOf(". ") + 1;
  return end ? [step.slice(0, end), step.slice(end + 1)] : [step, ""];
}
