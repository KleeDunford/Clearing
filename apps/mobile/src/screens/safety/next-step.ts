import { safetyWords } from "@clearing/content/safety";
import { safetyStepsLeft } from "@clearing/core";
import type { Data, SafetyItem } from "@clearing/core";

/** The first of the steps for something on the list that they haven't done. Null after the last. */
export const nextStep = (data: Data, item: SafetyItem): string | null =>
  safetyStepsLeft(data, item, safetyWords.items[item].fixes)[0] ?? null;
