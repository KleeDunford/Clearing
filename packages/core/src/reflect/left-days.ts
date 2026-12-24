/**
 * Days that nobody looked back on, and on which something left the house: they said so on Today or in
 * What's waiting. It stands on its day among the look-backs all the same, with that and nothing else.
 */
import { applyChanges, list } from "../data";
import { undoLeaving } from "../sort/leaving";
import type { LeavingRef } from "../sort/leaving";
import type { Change, Data, DateKey, Ms, WentOut } from "../types";
import { isForAnother, leftHome } from "./day";

export interface LeftDay {
  date: DateKey;
  /** What left, in the lines a look-back has for it. */
  wentOut: (WentOut & { ref: LeavingRef })[];
}

/** The days without a look-back on which something they had planned to let go left, newest first. */
export function leftDays(data: Data): LeftDay[] {
  // The list of somebody who is here for another person holds their own days only.
  if (isForAnother(data)) return [];
  // In a record from before the day was kept with the answer, the list it is on knows better.
  const days = list(data, "reflections");
  const known = new Set(days.flatMap((d) => [...d.wentOut.map((w) => w.id), ...(d.boxIds ?? [])]));
  const byDate = new Map<DateKey, LeftDay["wentOut"]>();
  for (const { on, line, ref, plan } of leftHome(data)) {
    if (!ref || !plan || plan.offTheDays || data.reflections[on]) continue;
    if (!plan.leftOn && known.has(line.id)) continue;
    byDate.set(on, [...(byDate.get(on) ?? []), { ...line, ref }]);
  }
  return [...byDate]
    .map(([date, wentOut]) => ({ date, wentOut }))
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}
export const leftDay = (data: Data, date: DateKey): LeftDay | null =>
  leftDays(data).find((day) => day.date === date) ?? null;

/** A look-back they delete is gone from the list: what left on that day doesn't bring it back. */
export function keepLeftOff(data: Data, date: DateKey, now: Ms): Change[] {
  const changes: Change[] = [];
  for (const { on, ref, plan } of leftHome(data))
    if (on === date && ref && plan)
      // One after the other: two parts of a pile are in one record.
      changes.push(
        ...undoLeaving(
          applyChanges(data, changes),
          ref,
          { ...plan, leftOn: on, offTheDays: true },
          now,
        ),
      );
  return changes;
}
