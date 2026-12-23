/**
 * Rooms and what they are for (S9). The one number is how well the person can use a room, never how
 * much is in it.
 */
import { applyChanges, list, makeId, profileOf, put } from "../data";
import { rewardRoomBetter } from "../glade";
import { daysBetween, journalDateFor } from "../time";
import type {
  Change,
  Data,
  DateKey,
  Id,
  Ms,
  Room,
  RoomKind,
  RoomRating,
  RoomStep,
  RoomUse,
} from "../types";

export const ROOM_KINDS: readonly RoomKind[] = [
  "kitchen",
  "bedroom",
  "bathroom",
  "living",
  "hall",
  "dining",
  "office",
  "garage",
  "outside",
  "other",
];
export const ROOM_USES: readonly RoomUse[] = [1, 2, 3, 4, 5];

/* ------------------------------------------------------------------- reading */

/** Rooms in use, in the person's own order. */
export function activeRooms(data: Data): Room[] {
  return list(data, "rooms")
    .filter((r) => !r.archived)
    .sort((a, b) => a.order - b.order);
}

/** The room they are starting with: the one they chose, or the first on their list. */
export function roomInFocus(data: Data): Room | null {
  const chosen = data.rooms[profileOf(data).firstRoomId ?? ""];
  return chosen && !chosen.archived ? chosen : (activeRooms(data)[0] ?? null);
}

export function archivedRooms(data: Data): Room[] {
  return list(data, "rooms").filter((r) => r.archived);
}

/** Every rating of a room, oldest first. At most one a day. */
export function ratingsOf(data: Data, roomId: Id): RoomRating[] {
  return list(data, "roomRatings")
    .filter((r) => r.roomId === roomId)
    .sort((a, b) => (a.journalDate < b.journalDate ? -1 : 1));
}

export function latestRating(data: Data, roomId: Id): RoomRating | null {
  return ratingsOf(data, roomId).at(-1) ?? null;
}

/** Open steps first, safety before the rest; then the finished ones, latest first. */
export function stepsInOrder(room: Room): RoomStep[] {
  const open = room.steps.filter((s) => s.doneAt === null);
  const done = room.steps.filter((s) => s.doneAt !== null);
  return [
    ...open.filter((s) => s.safety),
    ...open.filter((s) => !s.safety),
    ...done.sort((a, b) => b.doneAt! - a.doneAt!),
  ];
}

/** One small area they have begun to sort. */
export interface StartedArea {
  /** In their words. Empty when they didn't say. */
  area: string;
  /** All the time they gave it so far, over every session. */
  seconds: number;
  lastOn: DateKey;
}

/** What they have begun to sort in a room, latest first. The same area is there once. */
export function startedIn(data: Data, roomId: Id): StartedArea[] {
  const areas = new Map<string, StartedArea>();
  for (const s of list(data, "sorts").reverse()) {
    if (s.roomId !== roomId || s.firstTry) continue;
    const area = s.area.trim();
    const key = area.toLowerCase();
    const known = areas.get(key);
    if (known) known.seconds += s.actualSeconds;
    else areas.set(key, { area, seconds: s.actualSeconds, lastOn: s.journalDate });
  }
  return [...areas.values()];
}

/** Something they wrote about a room: with a rating, or after sorting there. */
export interface RoomNote {
  id: string;
  on: DateKey;
  text: string;
  /** What they were sorting. Null for a note about how the room is working. */
  area: string | null;
}

/** Every word they wrote about a room, newest first. */
export function notesIn(data: Data, roomId: Id): RoomNote[] {
  const rated = ratingsOf(data, roomId).map((r) => ({
    at: r.createdAt,
    note: { id: r.id, on: r.journalDate, text: r.note, area: null },
  }));
  const sorted = list(data, "sorts")
    .filter((s) => s.roomId === roomId)
    .flatMap((s) =>
      [s.hardest, s.easier].map((text, i) => ({
        at: s.createdAt,
        note: { id: `${s.id}:${i}`, on: s.journalDate, text, area: s.area.trim() },
      })),
    );
  return [...rated, ...sorted]
    .filter(({ note }) => note.text.trim())
    .sort((a, b) => b.at - a.at)
    .map(({ note }) => note);
}

export type RoomChange = "first" | "better" | "same" | "harder";

/** The latest rating against the one before it. Null when the room has never been rated. */
export function roomChange(data: Data, roomId: Id): RoomChange | null {
  const [last, before] = ratingsOf(data, roomId).reverse();
  if (!last) return null;
  if (!before) return "first";
  if (last.use === before.use) return "same";
  return last.use > before.use ? "better" : "harder";
}

const RATE_EVERY_DAYS = 7;

/**
 * The one room to ask about this week, or null. Any rating in the last seven days means no
 * question, however many rooms there are, and a new room gets a week before it is asked about.
 */
export function roomToRate(data: Data, today: DateKey): Room | null {
  const rooms = activeRooms(data).map((room) => ({
    room,
    rated: latestRating(data, room.id)?.journalDate ?? null,
  }));
  const daysAgo = (date: DateKey) => daysBetween(date, today);
  if (rooms.some(({ rated }) => rated !== null && daysAgo(rated) < RATE_EVERY_DAYS)) return null;
  const waiting = rooms
    .map(({ room, rated }) => ({
      room,
      days: daysAgo(rated ?? journalDateFor(room.createdAt)),
    }))
    .filter(({ days }) => days >= RATE_EVERY_DAYS)
    .sort((a, b) => b.days - a.days);
  return waiting[0]?.room ?? null;
}

/* ------------------------------------------------------------------- writing */

export interface NewRoom {
  /** From `makeId`. The caller makes it, so it can open the room it has made. */
  id: Id;
  name: string;
  kind: RoomKind;
  purpose: string;
  steps?: readonly { text: string; safety: boolean }[];
}

export function addRoom(data: Data, input: NewRoom, now: Ms): Change[] {
  const { id, kind, steps = [] } = input;
  return [
    put("rooms", {
      id,
      kind,
      name: input.name.trim(),
      purpose: input.purpose.trim(),
      steps: steps.map((s, i) => ({
        id: makeId(now, `${id}:${i}`),
        text: s.text,
        safety: s.safety,
        doneAt: null,
      })),
      order: Math.max(-1, ...Object.values(data.rooms).map((r) => r.order)) + 1,
      archived: false,
      createdAt: now,
      updatedAt: now,
    }),
  ];
}

export function editRoom(
  data: Data,
  roomId: Id,
  edit: Partial<Pick<Room, "name" | "kind" | "purpose">>,
  now: Ms,
): Change[] {
  return change(data, roomId, now, (room) => ({
    kind: edit.kind ?? room.kind,
    // A room keeps its name when the field is emptied; a purpose may be cleared.
    name: edit.name?.trim() || room.name,
    purpose: edit.purpose?.trim() ?? room.purpose,
  }));
}

/** Puts a room away, or brings it back. Its steps and ratings stay. */
export function archiveRoom(data: Data, roomId: Id, archived: boolean, now: Ms): Change[] {
  return change(data, roomId, now, () => ({ archived }));
}

/** Saves a new order. Only rooms that moved are written. */
export function reorderRooms(data: Data, roomIds: readonly Id[], now: Ms): Change[] {
  return roomIds.flatMap((id, order) =>
    data.rooms[id]?.order === order ? [] : change(data, id, now, () => ({ order })),
  );
}

export function addStep(
  data: Data,
  roomId: Id,
  step: { id: Id; text: string; safety: boolean },
  now: Ms,
): Change[] {
  const text = step.text.trim();
  // A second tap on the same idea adds nothing. A finished step can be added again.
  const waiting = data.rooms[roomId]?.steps.some((s) => s.doneAt === null && s.text === text);
  if (!text || waiting) return [];
  return change(data, roomId, now, (room) => ({
    steps: [...room.steps, { id: step.id, text, safety: step.safety, doneAt: null }],
  }));
}

/** Puts back a step that was taken off, as it was. */
export function putStepBack(data: Data, roomId: Id, step: RoomStep, now: Ms): Change[] {
  if (data.rooms[roomId]?.steps.some((s) => s.id === step.id)) return [];
  return change(data, roomId, now, (room) => ({ steps: [...room.steps, step] }));
}

export function removeStep(data: Data, roomId: Id, stepId: Id, now: Ms): Change[] {
  return change(data, roomId, now, (room) => ({
    steps: room.steps.filter((s) => s.id !== stepId),
  }));
}

/** Ticks a step off, or puts it back. */
export function toggleStep(data: Data, roomId: Id, stepId: Id, now: Ms): Change[] {
  return change(data, roomId, now, (room) => ({
    steps: room.steps.map((s) =>
      s.id === stepId ? { ...s, doneAt: s.doneAt === null ? now : null } : s,
    ),
  }));
}

/** Ticks off every waiting step with one of these texts, in any room. */
export function finishSteps(data: Data, texts: readonly string[], now: Ms): Change[] {
  return markSteps(data, texts, null, now, now);
}

/** Takes `finishSteps` back: only the ticks it made, at that moment. */
export function reopenSteps(data: Data, texts: readonly string[], done: Ms, now: Ms): Change[] {
  return markSteps(data, texts, done, null, now);
}

function markSteps(
  data: Data,
  texts: readonly string[],
  from: Ms | null,
  doneAt: Ms | null,
  now: Ms,
): Change[] {
  const hit = (s: Room["steps"][number]) => s.doneAt === from && texts.includes(s.text);
  return activeRooms(data)
    .filter((room) => room.steps.some(hit))
    .flatMap((room) =>
      change(data, room.id, now, () => ({
        steps: room.steps.map((s) => (hit(s) ? { ...s, doneAt } : s)),
      })),
    );
}

/**
 * Saves today's rating; rating again the same day replaces it. The glade then looks at the ratings
 * and opens its next part if this room works better than it ever has (I6). That is never undone.
 */
export function rateRoom(data: Data, roomId: Id, use: RoomUse, note: string, now: Ms): Change[] {
  if (!data.rooms[roomId]) return [];
  const journalDate = journalDateFor(now);
  const id = `${roomId}:${journalDate}`;
  const changes = [
    put("roomRatings", {
      id,
      roomId,
      journalDate,
      use,
      note: note.trim(),
      createdAt: data.roomRatings[id]?.createdAt ?? now,
      updatedAt: now,
    }),
  ];
  return [...changes, ...rewardRoomBetter(applyChanges(data, changes), now)];
}

function change(data: Data, id: Id, now: Ms, edit: (room: Room) => Partial<Room>): Change[] {
  const room = data.rooms[id];
  return room ? [put("rooms", { ...room, ...edit(room), updatedAt: now })] : [];
}
