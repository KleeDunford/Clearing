/**
 * Kind thoughts about a day, for after the look-back. They are about the day that was written
 * down and never about a thing. The words live in packages/content and are passed in.
 */
import { closingFor } from "../reflect";
import type { ReflectClosing } from "../reflect";
import { dayNumber } from "../time";
import type { Data, DateKey, Id } from "../types";

export interface DayThought {
  id: Id;
  title: string;
  body: string;
  /** The kind of day it was written for. Null fits any. */
  day: Extract<ReflectClosing, "hard" | "cameIn"> | null;
}

/**
 * The ones for this kind of day first, then the rest. Each day starts three further along, so the
 * second and third they read tonight are not what tomorrow opens with.
 */
export function dayThoughts(
  thoughts: readonly DayThought[],
  data: Data,
  date: DateKey,
): DayThought[] {
  const looked = data.reflections[date];
  const kind = looked ? closingFor(looked) : null;
  const from = (some: readonly DayThought[]) => {
    const at = some.length ? (3 * dayNumber(date)) % some.length : 0;
    return [...some.slice(at), ...some.slice(0, at)];
  };
  const fits = thoughts.filter((t) => t.day !== null && t.day === kind);
  return [...from(fits), ...from(thoughts.filter((t) => t.day === null))];
}
