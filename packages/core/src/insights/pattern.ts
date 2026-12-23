/**
 * A pattern is either ready to show, or says how many more of what it needs. The screens never
 * guess why a chart is empty.
 */

/** What a pattern is still waiting for. The words are in content/patterns `waitingFor`. */
export type PatternUnit =
  | "sessions"
  | "temptedDays"
  | "placeDays"
  | "pauseDays"
  | "beliefDays"
  | "feelingDays"
  | "ratings"
  | "weeks"
  | "checks";

export type Pattern<T> =
  ({ ready: true } & T) | { ready: false; unit: PatternUnit; have: number; need: number };

export function whenEnough<T>(
  unit: PatternUnit,
  have: number,
  need: number,
  value: () => T,
): Pattern<T> {
  return have < need ? { ready: false, unit, have, need } : { ready: true, ...value() };
}

export interface PatternCount<K> {
  key: K;
  count: number;
}

/**
 * The one that clearly stands out, or null. A tie or a near tie has no leader, because saying "it's
 * Saturdays" on a difference of one would be reading tea leaves. A guess: three or more, at least
 * two ahead of the next, and at least half as many again.
 */
export function standsOut<K>(counts: readonly PatternCount<K>[]): K | null {
  const [first, second] = [...counts].sort((a, b) => b.count - a.count);
  if (!first || first.count < 3) return null;
  const next = second?.count ?? 0;
  return first.count - next >= 2 && first.count >= next * 1.5 ? first.key : null;
}

/** To one decimal place. */
export function average(values: readonly number[]): number {
  if (!values.length) return 0;
  return Math.round((values.reduce((sum, v) => sum + v, 0) / values.length) * 10) / 10;
}
