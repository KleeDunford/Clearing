/**
 * A pattern is either ready to show, or says how many more of what it needs. The screens never
 * guess why a chart is empty.
 */

/** What a pattern is still waiting for. No page says so: they would read as things to do. */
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

const MIN_TOP = 3;

/**
 * The one that clearly stands out, or null. Three out of three does. Saying "it's Saturdays" on
 * three against one would be reading tea leaves, so with others beside it it needs a lead that chance
 * seldom gives: four against one, seven against three, twelve against six. `insights.test.ts` holds
 * it against notes with no pattern in them, and it named a weekday in about 1 of 40.
 */
export function standsOut<K>(counts: readonly PatternCount<K>[]): K | null {
  const [first, second] = [...counts].sort((a, b) => b.count - a.count);
  if (!first || first.count < MIN_TOP) return null;
  const next = second?.count ?? 0;
  const lead = first.count - next;
  return lead > 0 && lead ** 2 >= 1.5 * (first.count + next) ? first.key : null;
}

/** The one that came up on more days than any other. Null when two are level, or nothing came up. */
export function most<K>(counts: readonly PatternCount<K>[]): K | null {
  const [first, second] = [...counts].sort((a, b) => b.count - a.count);
  return first && first.count > (second?.count ?? 0) ? first.key : null;
}

/** To one decimal place. */
export function average(values: readonly number[]): number {
  if (!values.length) return 0;
  return Math.round((values.reduce((sum, v) => sum + v, 0) / values.length) * 10) / 10;
}
