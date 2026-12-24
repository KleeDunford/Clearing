/**
 * A step they chose for a room. It leads Today once every lesson is read, and with a letter before
 * any lesson. A thing whose day has come goes first (see index.ts). Often it is nothing, and that is
 * a good day too (P3).
 */
import { practiceDates } from "../roadmap/habits";
import { activeRooms, roomInFocus, stepsInOrder } from "../rooms";
import { safetyOpen } from "../safety";
import { isBetween, letterWaits, openLetter } from "../safety/letter";
import { restsFromRoom, restsFromSorting } from "../sort/places";
import { addDays, journalDateFor } from "../time";
import type { Data, DateKey, Room, RoomStep } from "../types";
import { nameFor } from "./half-done";

/** `room` and `step` are null when names stay off this screen. */
export interface TheirAction {
  kind: "roomStep";
  route: string;
  room: string | null;
  step: string | null;
  /** No step waits in any room yet: this is the way to pick one. */
  toPick?: boolean;
}

/** The first step that waits in a room, beginning with the room they said matters most. */
function waitingInRooms(data: Data, today: DateKey): { room: Room; step: RoomStep } | null {
  const first = roomInFocus(data);
  for (const room of [...(first ? [first] : []), ...activeRooms(data)]) {
    if (restsFromRoom(data, room.id, today)) continue;
    const step = stepsInOrder(room).find((s) => !s.doneAt);
    if (step) return { room, step };
  }
  return null;
}
const onItsPage = (data: Data, { room, step }: { room: Room | null; step: RoomStep | null }) => ({
  kind: "roomStep" as const,
  route: room ? `/room/${room.id}` : "/rooms",
  room: nameFor(data, room?.name ?? ""),
  step: nameFor(data, step?.text ?? ""),
  ...(step ? null : { toPick: true }),
});

/**
 * With a letter, the rooms: a landlord looks at those too. A step that waits in one of them, or, once
 * nothing about the letter and nothing on the safety list is open, the room to pick one in: the one
 * they said matters most, or null when there is none yet. Null on the day itself and after it, and
 * for a while after a sort that was too much. After one step a day nobody is sent for another.
 */
export function roomForLetter(
  data: Data,
  today: DateKey,
): { room: Room | null; step: RoomStep | null } | null {
  const letter = openLetter(data);
  if (!letterWaits(data) || (letter?.day && letter.day <= today)) return null;
  const waits = waitingInRooms(data, today);
  if (waits) return waits;
  const didOne = activeRooms(data).some((room) =>
    room.steps.some((s) => s.doneAt && journalDateFor(s.doneAt) === today),
  );
  const over = !letter || isBetween(letter);
  if (over || didOne || restsFromSorting(data, today) || safetyOpen(data, today).length)
    return null;
  return { room: roomInFocus(data), step: null };
}
export function letterRoomToday(data: Data, today: DateKey): TheirAction | null {
  const next = roomForLetter(data, today);
  return next && onItsPage(data, next);
}

export function theirNext(data: Data, today: DateKey): TheirAction | null {
  // A day off after each day of practice.
  const practised = [...practiceDates(data, "place"), ...practiceDates(data, "safe")];
  if (practised.includes(today) || practised.includes(addDays(today, -1))) return null;
  const next = waitingInRooms(data, today);
  return next && onItsPage(data, next);
}
