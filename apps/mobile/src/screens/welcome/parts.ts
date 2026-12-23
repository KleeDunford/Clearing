/** The steps that ask several things ask them one at a time. This works out which one is next. */
import { FIRST_SAFETY_ITEMS, onrampProgress, STICKING_POINTS } from "@clearing/core";
import type { OnrampDraft, OnrampStep } from "@clearing/core";

const PARTS: Partial<Record<OnrampStep, number>> = {
  /** Which room, then what for. */
  room: 2,
  sticking: STICKING_POINTS.length,
  safety: FIRST_SAFETY_ITEMS.length,
  /** Pick a thing, then guess. */
  tryGuess: 2,
};
export const partsIn = (step: OnrampStep) => PARTS[step] ?? 1;

/** The first question without an answer, or the last one. For coming back to a step. */
export function openPart(draft: OnrampDraft): number {
  const last = partsIn(draft.step) - 1;
  const firstGap = (keys: readonly string[], answers: object) => {
    const gap = keys.findIndex((k) => !(k in answers));
    return gap < 0 ? last : gap;
  };
  switch (draft.step) {
    case "room":
      return draft.room ? 1 : 0;
    case "sticking":
      return firstGap(STICKING_POINTS, draft.sticking);
    case "safety":
      return firstGap(FIRST_SAFETY_ITEMS, draft.safety);
    case "tryGuess":
      return draft.firstTry?.thing.trim() ? 1 : 0;
    default:
      return 0;
  }
}

/** Where each screen sits inside its step, so the bar creeps on with every answer. */
const SPAN: Partial<Record<OnrampStep, [from: number, to: number]>> = {
  sticking: [0, 0.7],
  safety: [0.7, 1],
  tryGuess: [0, 0.4],
  tryDecide: [0.4, 0.6],
  tryRate: [0.6, 0.8],
  tryResult: [0.8, 1],
};
export function progressOf(draft: OnrampDraft, part: number): number {
  const { step, total } = onrampProgress(draft);
  const [from, to] = SPAN[draft.step] ?? [0, 1];
  return (step - 1 + from + ((to - from) * (part + 1)) / partsIn(draft.step)) / total;
}
