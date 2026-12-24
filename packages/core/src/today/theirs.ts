/**
 * What leads Today once every lesson is read: a step they chose for a room. A thing whose day has
 * come goes first (see index.ts). Often it is nothing, and that is a good day too (P3).
 */
import { practiceDates } from "../roadmap/habits";
import { activeRooms, roomInFocus, stepsInOrder } from "../rooms";
import { restsFromRoom } from "../sort/places";
import { addDays } from "../time";
import type { Data, DateKey, Id } from "../types";
import { nameFor } from "./half-done";

/** `room` and `step` are null when names stay off this screen. */
export interface TheirAction {
  kind: "roomStep";
  route: string;
  roomId: Id;
  room: string | null;
  step: string | null;
}

export function theirNext(data: Data, today: DateKey): TheirAction | null {
  // A day off after each day of practice.
  const practised = [...practiceDates(data, "place"), ...practiceDates(data, "safe")];
  if (practised.includes(today) || practised.includes(addDays(today, -1))) return null;
  const first = roomInFocus(data);
  for (const room of [...(first ? [first] : []), ...activeRooms(data)]) {
    if (restsFromRoom(data, room.id, today)) continue;
    const step = stepsInOrder(room).find((s) => !s.doneAt);
    if (step)
      return {
        kind: "roomStep",
        route: `/room/${room.id}`,
        roomId: room.id,
        room: nameFor(data, room.name),
        step: nameFor(data, step.text),
      };
  }
  return null;
}
