/**
 * Keep it or let it go: two short lists of reasons. Both sides are real reasons, and nothing here
 * adds them up. One strong reason can outweigh five small ones, and the person is the judge.
 */
export type Side = "keep" | "letGo";
export type TwoSides = Record<Side, string[]>;
export const NO_REASONS: TwoSides = { keep: [], letGo: [] };

/** Adds a reason. Blank ones, and ones already there, change nothing. */
export function addReason(sides: TwoSides, side: Side, text: string): TwoSides {
  const reason = text.trim();
  if (!reason || sides[side].includes(reason)) return sides;
  return { ...sides, [side]: [...sides[side], reason] };
}
export function removeReason(sides: TwoSides, side: Side, reason: string): TwoSides {
  return { ...sides, [side]: sides[side].filter((r) => r !== reason) };
}
