/**
 * What was started and left halfway, in a file they saved. It comes back where it can still be gone
 * on with. It never takes the place of anything on this device that is newer or finished, and two
 * evenings begun apart are joined like any other day.
 */
import { applyChanges, COLLECTIONS, draftOf, list, put } from "../data";
import type { MaybeLook } from "../maybe";
import { blankDay, closeLookBacks, joinDay, unfinishedDays } from "../reflect";
import type { KeptDay, ReflectionDraft } from "../reflect";
import { baseWithoutLosses } from "../reflect/join";
import type { Change, Data, DateKey, Draft, DraftName, Id, Ms } from "../types";
import type { Start } from "./new-phone";

/**
 * `data` is this device with the records of the file in it already, and `here` is when anything on it
 * was last changed before that.
 */
export function bringHalfway(
  data: Data,
  drafts: readonly Draft[],
  { start, here }: { start: Start; here: Ms },
  now: Ms,
): Change[] {
  const changes = drafts.flatMap((theirs) => {
    const ours = data.drafts[theirs.id];
    const at = Math.min(theirs.updatedAt, now);
    const value = stillOpen(data, { ...theirs, updatedAt: at }, start, here);
    if (value === null) return [];
    return [
      put("drafts", {
        ...theirs,
        value,
        createdAt: ours?.createdAt ?? theirs.createdAt,
        updatedAt: Math.max(at, ours?.updatedAt ?? 0),
      }),
    ];
  });
  // An evening whose day has closed since is saved, like every other one.
  return changes.some(({ id }) => id === "lookBack")
    ? [...changes, ...closeLookBacks(applyChanges(data, changes), now)]
    : changes;
}

/** What to go on from here, or null when there is nothing in it that this device needs. */
function stillOpen(data: Data, theirs: Draft, start: Start, here: Ms): unknown {
  const { value, updatedAt: at } = theirs;
  const name = theirs.id as DraftName;
  const ours = data.drafts[name];
  switch (name) {
    case "pause":
    case "sort": {
      const { id } = value as { id: Id };
      const finished = data[name === "pause" ? "pauses" : "sorts"][id];
      if (finished && finished.updatedAt >= at) return null;
      // There is room for one. The one that is open here stays, unless this is the same, further on.
      const same = (ours?.value as { id?: Id } | undefined)?.id === id;
      return !ours || (same && at > ours.updatedAt) ? value : null;
    }
    case "checkIn":
      return ours || list(data, "checkIns").some((c) => c.updatedAt >= at) ? null : value;
    case "maybe":
      return withLooks(data, theirs);
    case "lookBack":
      return withDays(data, value as Record<DateKey, KeptDay>, start);
    default:
      // On a device with days of its own, the page these words were typed on can be saved by now.
      return ours || (start === "lived" && at <= here) ? null : value;
  }
}

/** With the looks at a box that is here, and that nobody has looked into since. */
function withLooks(data: Data, { value, updatedAt: at }: Draft): unknown {
  const ours = draftOf<Record<Id, MaybeLook>>(data, "maybe") ?? {};
  const more = Object.entries(value as Record<Id, MaybeLook>).filter(([id]) => {
    const box = data.maybeBoxes[id];
    return box && !ours[id] && box.updatedAt <= at;
  });
  return more.length ? { ...ours, ...Object.fromEntries(more) } : null;
}

/** With the evenings that say something this device doesn't have. */
function withDays(data: Data, theirs: Record<DateKey, KeptDay>, start: Start): unknown {
  const ours = unfinishedDays(data);
  const more = Object.entries(theirs).flatMap(([date, half]): [DateKey, KeptDay][] => {
    const open = ours[date];
    const there = open?.draft ?? data.reflections[date];
    if (!there) return [[date, half]];
    const newer = half.at > (open?.at ?? data.reflections[date]!.updatedAt);
    // Gone on with here since. On a phone that was only just set up it was begun anew.
    if (!newer && start !== "new") return [];
    const base = baseWithoutLosses(half.base ?? blankDay(date), half.draft);
    const both = newer ? joinDay(base, half.draft, there) : joinDay(base, there, half.draft);
    if (saysOf(both) === saysOf(there)) return [];
    return [[date, { ...(open ?? half), draft: both, at: Math.max(half.at, open?.at ?? 0) }]];
  });
  return more.length ? { ...ours, ...Object.fromEntries(more) } : null;
}
const saysOf = (day: ReflectionDraft) =>
  JSON.stringify([
    [day.cameIn, day.wentOut, day.arrived ?? []],
    [day.urgesRidden, day.feelings, day.beliefs, day.dayRating],
    [day.learned, day.reframe],
  ]);

/** When anything on this device was last changed. */
export const lastChanged = (data: Data): Ms =>
  Math.max(0, ...COLLECTIONS.flatMap((name) => list(data, name).map((r) => r.updatedAt)));
