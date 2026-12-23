import { safetyWords } from "@clearing/content/safety";
import {
  doSafetyStep,
  SAFETY_ITEMS,
  safetyOf,
  toggleStep,
  undoSafetyStep,
} from "@clearing/core";
import type { Change, Data, Ms, Room, RoomStep } from "@clearing/core";

/**
 * Ticks a room's step, or takes the tick back. A step that is also one of the first steps for
 * something on the safety list is ticked there too, so nobody does it twice.
 */
export function tickStep(data: Data, room: Room, step: RoomStep, now: Ms): Change[] {
  const { answers } = safetyOf(data);
  const item = SAFETY_ITEMS.find(
    (i) => answers[i] === "problem" && safetyWords.items[i].fixes.includes(step.text),
  );
  const change = step.doneAt === null ? doSafetyStep : undoSafetyStep;
  const both = item ? change(data, item, step.text, now) : [];
  return both.some((c) => "id" in c && c.id === room.id) ? both : toggle(data, room, step, now);
}

const toggle = (data: Data, room: Room, step: RoomStep, now: Ms) =>
  toggleStep(data, room.id, step.id, now);
