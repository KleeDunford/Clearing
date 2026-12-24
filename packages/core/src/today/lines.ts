import { draw } from "../random";
import { dayNumber } from "../time";
import type { DateKey } from "../types";

/** The order of `n` lines in one round. Each round has its own, and none starts as the last ended. */
function roundOf(n: number, round: number): number[] {
  const mixed = (r: number) =>
    Array.from({ length: n }, (_, i) => i).sort(
      (a, b) => draw("lines", n, r, a) - draw("lines", n, r, b),
    );
  const order = mixed(round);
  // With two lines they take turns. With more, the end of a round is never touched by this.
  if (n === 2) return [0, 1];
  if (order[0] === mixed(round - 1).at(-1)) order.splice(0, 2, order[1]!, order[0]!);
  return order;
}

/**
 * One of several lines for a day. They come in a mixed order, all of them once before any comes
 * back, and never the same one two days running. The day decides, so nothing changes on a refresh.
 */
export function lineFor<T>(lines: readonly [T, ...T[]], date: DateKey): T {
  const n = lines.length;
  if (n === 1) return lines[0];
  const day = dayNumber(date);
  const round = Math.floor(day / n);
  return lines[roundOf(n, round)[day - round * n]!] ?? lines[0];
}
