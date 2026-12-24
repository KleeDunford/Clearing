/** A spot they began and don't mean to go on with: it leaves the room's page and the next sort. */
import { applyChanges } from "../data";
import { leavePlaceAlone, markPlace } from "../sort/places";
import type { Change, Data, Id, Ms } from "../types";

/**
 * "It's finished" or "Leave it as it is". `sortId` is the latest sort there, as in `StartedPlace`;
 * one that is still open is closed on the sort's own page. Nothing else about the sort changes, and
 * `markPlace(data, sortId, true, now)` takes it back.
 */
export function closeSpot(
  data: Data,
  sortId: Id | null,
  how: "finished" | "left",
  now: Ms,
): Change[] {
  if (sortId === null) return [];
  const closed = markPlace(data, sortId, false, now);
  if (how === "finished" || !closed.length) return closed;
  return [...closed, ...leavePlaceAlone(applyChanges(data, closed), sortId, true, now)];
}
