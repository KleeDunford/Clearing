/**
 * The spots they have sorted: which are begun and not finished, and what was done and written
 * where. A spot goes by the words they gave it and its room. "The workbench" in the garage is one
 * place, however many evenings it takes.
 *
 * Minutes here are only there to say "you have been here before". They are never added up over
 * places, compared, or set against a target (P12).
 */
import { draftOf, keepDraft, list, put } from "../data";
import { daysBetween, journalDateFor, MINUTE_MS } from "../time";
import type { Change, Data, DateKey, Id, Ms, SortCategory, SortSession } from "../types";
import { sortedFor, timerNow } from "./timer";
import type { SortTimer } from "./timer";

/** A spot they began and left with more to do. */
export interface StartedPlace {
  /** The latest sort there. Null for one that is still open: closed half-way and kept. */
  sortId: Id | null;
  /** In their words. Blank when they gave only the room. */
  area: string;
  roomId: Id | null;
  category: SortCategory;
  /**
   * Whole minutes there since the spot was last finished, 0 for less than one. While `running`, the
   * minutes of this start alone, as the sort itself shows them.
   */
  minutes: number;
  /** They are sorting there right now, as far as anyone knows: the app was closed meanwhile. */
  running: boolean;
  /** Not to be brought up anywhere but where they pick an area and in its room. */
  leaveAlone: boolean;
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
  earlier?: Ms;
  leaveAlone?: SortSession["leaveAlone"];
}

/**
 * Spots they started and left, the latest first. For the next sort, for Today, and for a room when
 * it is given. The last sort there decides: once they finish one, the spot is off the list.
 *
 * With `now`, a sort that is still running shows the time it has got to. Without, the time when the
 * app was last seen there.
 */
export function startedPlaces(data: Data, roomId?: Id, now?: Ms): StartedPlace[] {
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
    const total = since.reduce((sum, s) => sum + s.actualSeconds * 1000, open);
    places.push({
      area: spot.area.trim(),
      roomId: spot.roomId ?? since.find((s) => s.roomId)?.roomId ?? null,
      category: spot.category,
      minutes: Math.floor((more.running ? open : total) / MINUTE_MS),
      ...more,
    });
  };

  const open = draftOf<OpenSort>(data, "sort");
  if (open?.trail.includes("sorting") && isPlace(open)) {
    const at = data.drafts.sort!.updatedAt;
    const timer = timerNow(open.timer, at, now ?? at);
    const running = timer.startedAt !== null;
    seen.push(open);
    add(
      open,
      {
        sortId: null,
        running,
        leaveAlone: !!open.leaveAlone && !running,
        lastOn: journalDateFor(at),
        route: "/sort",
      },
      sortedFor(timer, now ?? at) + (running ? 0 : (open.earlier ?? 0)),
    );
  }
  for (const s of all) {
    if (!isPlace(s) || seen.some((other) => sameSpot(s, other))) continue;
    seen.push(s);
    if (s.unfinished)
      add(
        s,
        {
          sortId: s.id,
          running: false,
          leaveAlone: !!s.leaveAlone,
          lastOn: s.journalDate,
          route: `/sort?again=${s.id}`,
        },
        0,
      );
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
  return [put("sorts", { ...s, unfinished, updatedAt: changedAt(s, now) })];
}
/** In older records, a pile that has gone left on the day of the last change, so that day stays. */
const changedAt = ({ letGoPlan, updatedAt }: SortSession, now: Ms): Ms =>
  letGoPlan?.done && !letGoPlan.leftOn ? updatedAt + 1 : now;

/* -------------------------------------------------- when nothing brings it up */

/** How long after "It's too much right now" nothing brings up sorting. A guess (P11). */
const REST_DAYS = 3;

/**
 * Their last sort was too much, today or in the last days. Then nothing about sorting comes from the
 * app. Going to sort by themselves is always open, and one that ends another way ends this too.
 */
export function restsFromSorting(data: Data, today: DateKey): boolean {
  const [last] = sessions(data);
  return last?.leaveAlone === "tooMuch" && daysBetween(last.journalDate, today) < REST_DAYS;
}

/** The day they stopped in a room because it was too much, and the one after. A guess (P11). */
const ROOM_RESTS_DAYS = 2;

/**
 * A room where their last sort was too much has a day's rest: nothing brings up any other job in it
 * either. What is unsafe is not a job like the others, and going there by themselves is always open.
 */
export function restsFromRoom(data: Data, roomId: Id, today: DateKey): boolean {
  const last = sessions(data).find((s) => s.roomId === roomId);
  return last?.leaveAlone === "tooMuch" && daysBetween(last.journalDate, today) < ROOM_RESTS_DAYS;
}

/**
 * The X beside a spot that is offered: nothing brings it up again until they have sorted there once
 * more. It stays where they pick an area and in its room. `alone` false takes that back. `sortId` as
 * in `StartedPlace`: null is the sort that is still open.
 */
export function leavePlaceAlone(data: Data, sortId: Id | null, alone: boolean, now: Ms): Change[] {
  const leaveAlone = alone ? ("putAway" as const) : undefined;
  if (sortId === null) {
    const open = draftOf<OpenSort>(data, "sort");
    // Not a moment of sorting, so the time they were last seen there stays.
    return open
      ? keepDraft(data, "sort", { ...open, leaveAlone }, data.drafts.sort!.updatedAt)
      : [];
  }
  const s = data.sorts[sortId];
  if (!s || !!s.leaveAlone === alone) return [];
  const { leaveAlone: _was, ...rest } = s;
  return [
    put("sorts", { ...rest, ...(alone ? { leaveAlone } : null), updatedAt: changedAt(s, now) }),
  ];
}
