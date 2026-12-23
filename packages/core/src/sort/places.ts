/**
 * The spots they have sorted: which are begun and not finished, and what was done and written
 * where. A spot goes by the words they gave it and its room. "The workbench" in the garage is one
 * place, however many evenings it takes.
 *
 * Minutes here are only there to say "you have been here before". They are never added up over
 * places, compared, or set against a target (P12).
 */
import { draftOf, list, put } from "../data";
import { journalDateFor, MINUTE_MS } from "../time";
import type { Change, Data, DateKey, Id, Ms, SortCategory, SortSession } from "../types";
import { sortedFor } from "./timer";
import type { SortTimer } from "./timer";

/** A spot they began and left with more to do. */
export interface StartedPlace {
  /** The latest sort there. Null for one that is still open: closed half-way and kept. */
  sortId: Id | null;
  /** In their words. Blank when they gave only the room. */
  area: string;
  roomId: Id | null;
  category: SortCategory;
  /** Whole minutes there since the spot was last finished. 0 is less than one. */
  minutes: number;
  lastOn: DateKey;
  /** Where to go on: the open sort, or a new one there with everything filled in. */
  route: string;
}

type Spot = Pick<SortSession, "area" | "roomId">;
const nameOf = ({ area }: Spot) => area.trim().toLowerCase().replace(/\s+/g, " ");
/** The same words in two rooms are two places. A room left out could be either. */
const sameSpot = (a: Spot, b: Spot) =>
  nameOf(a) === nameOf(b) && (a.roomId === b.roomId || (!!nameOf(a) && (!a.roomId || !b.roomId)));

/** Every sort, the latest first. The one thing they tried in the welcome was not a place. */
const sessions = (data: Data) =>
  list(data, "sorts")
    .filter((s) => !s.firstTry)
    .reverse();

/** What `core` needs to know of a sort that is still open. */
interface OpenSort extends Spot {
  category: SortCategory;
  trail: readonly string[];
  timer: SortTimer;
}

/**
 * Spots they started and left, the latest first. For the next sort, for Today, and for a room when
 * it is given. The last sort there decides: once they finish one, the spot is off the list.
 */
export function startedPlaces(data: Data, roomId?: Id): StartedPlace[] {
  const seen: Spot[] = [];
  const places: StartedPlace[] = [];
  const all = sessions(data);

  const add = (
    spot: Spot & { category: SortCategory },
    more: Omit<StartedPlace, keyof Spot | "category" | "minutes">,
    open: Ms,
  ) => {
    // The sorts there, back to the last one that finished it.
    const there = all.filter((s) => sameSpot(s, spot));
    const finished = there.findIndex((s) => !s.unfinished);
    const since = finished < 0 ? there : there.slice(0, finished);
    const ms = since.reduce((sum, s) => sum + s.actualSeconds * 1000, open);
    places.push({
      area: spot.area.trim(),
      roomId: spot.roomId ?? since.find((s) => s.roomId)?.roomId ?? null,
      category: spot.category,
      minutes: Math.floor(ms / MINUTE_MS),
      ...more,
    });
  };

  const open = draftOf<OpenSort>(data, "sort");
  if (open?.trail.includes("sorting") && isPlace(open)) {
    const at = data.drafts.sort!.updatedAt;
    seen.push(open);
    add(
      open,
      { sortId: null, lastOn: journalDateFor(at), route: "/sort" },
      sortedFor(open.timer, at),
    );
  }
  for (const s of all) {
    if (!isPlace(s) || seen.some((other) => sameSpot(s, other))) continue;
    seen.push(s);
    if (s.unfinished)
      add(s, { sortId: s.id, lastOn: s.journalDate, route: `/sort?again=${s.id}` }, 0);
  }
  return roomId === undefined ? places : places.filter((p) => p.roomId === roomId);
}
const isPlace = (s: Spot) => !!s.area.trim() || !!s.roomId;

/**
 * Says whether there is more to do in a spot. The sort keeps everything else it holds. `sortId` is
 * the latest one there, as in `StartedPlace`.
 */
export function markPlace(data: Data, sortId: Id, unfinished: boolean, now: Ms): Change[] {
  const s = data.sorts[sortId];
  if (!s || !!s.unfinished === unfinished) return [];
  // A pile that has gone counts as gone on the day the record was last changed, so that day stays.
  const updatedAt = s.letGoPlan?.done ? s.updatedAt + 1 : now;
  return [put("sorts", { ...s, unfinished, updatedAt })];
}

/** Every sort in a room, the latest first, with what they wrote afterward. */
export const sortsInRoom = (data: Data, roomId: Id): SortSession[] =>
  sessions(data).filter((s) => s.roomId === roomId);

/** The sorts of one day, in the order they were done, for its look-back. */
export const sortsOn = (data: Data, date: DateKey): SortSession[] =>
  sessions(data)
    .filter((s) => s.journalDate === date)
    .reverse();
