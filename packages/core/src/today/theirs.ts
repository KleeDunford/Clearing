/**
 * What leads Today once every lesson is read: something of their own. A thing whose day has come
 * goes first (see index.ts), then a step they chose for a room, and now and then what their notes
 * show. Often it is nothing, and that is a good day too (P3).
 */
import { settingsOf } from "../data";
import { headline } from "../insights/headline";
import type { Headline } from "../insights/headline";
import { practiceDates } from "../roadmap/habits";
import { activeRooms, roomInFocus, stepsInOrder } from "../rooms";
import { restsFromRoom } from "../sort/places";
import { addDays, weekdayOf } from "../time";
import type { Data, DateKey, Id } from "../types";
import { nameFor } from "./half-done";

export type TheirAction =
  /** `room` and `step` are null when names stay off this screen. */
  | { kind: "roomStep"; route: string; roomId: Id; room: string | null; step: string | null }
  | { kind: "pattern"; route: "/patterns"; show: Headline };

const SUNDAY = 0;

export function theirNext(data: Data, today: DateKey): TheirAction | null {
  // The weekday most things come in on is worth knowing on that morning. The rest is for Sundays.
  // A room's name can stay off the first screen anyone sees, and a thought is read in full elsewhere.
  const found = headline(data, today).filter(
    (h) => h.code !== "helped" && !(h.code === "roomBetter" && settingsOf(data).discreet),
  );
  const show =
    found.find((h) => h.code === "weekday" && h.isToday) ??
    (weekdayOf(today) === SUNDAY ? found[0] : undefined);
  if (show) return { kind: "pattern", route: "/patterns", show };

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
