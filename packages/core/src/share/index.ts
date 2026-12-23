/**
 * Which updates to offer first on the Share screen: the ones that are true today or yesterday.
 * Bringing something in is offered on the same terms as leaving it (P12).
 *
 * It returns names and a day, never records, so no item, note, number or photo can travel into a
 * message by accident. Every update is always offered: people practice without logging it too.
 */
import { decidedOn } from "../pause/decided";
import { addDays } from "../time";
import type { Data, DateKey } from "../types";

export * from "./visit";

export const SHARE_IDS = [
  "lookBack",
  "sorted",
  "leftBehind",
  "cameIn",
  "company",
  "notNow",
  "handsOff",
] as const;
export type ShareId = (typeof SHARE_IDS)[number];
export type ShareDay = "today" | "yesterday";

export interface ShareIdea {
  id: ShareId;
  /** The day the message talks about. "today" unless the last time was yesterday. */
  day: ShareDay;
  /** True when Clearing has a record of it from today or yesterday. */
  happened: boolean;
}

export function shareIdeas(data: Data, today: DateKey): ShareIdea[] {
  const yesterday = addDays(today, -1);
  const reflections = Object.values(data.reflections);
  /** The days something was decided this way, at once or after waiting. */
  const decided = (result: "left" | "took") =>
    Object.values(data.pauses).flatMap((p) => {
      if (p.outcome === result) return p.journalDate;
      return p.waitResult === result ? (decidedOn(p) ?? []) : [];
    });
  const dates: Partial<Record<ShareId, DateKey[]>> = {
    lookBack: reflections.map((r) => r.id),
    sorted: Object.values(data.sorts).map((s) => s.journalDate),
    leftBehind: decided("left"),
    cameIn: [...decided("took"), ...reflections.filter((r) => r.cameIn.length).map((r) => r.id)],
  };
  const ideas = SHARE_IDS.map((id): ShareIdea => {
    const on = dates[id] ?? [];
    const isToday = on.includes(today);
    const happened = isToday || on.includes(yesterday);
    return { id, day: happened && !isToday ? "yesterday" : "today", happened };
  });
  return [...ideas.filter((i) => i.happened), ...ideas.filter((i) => !i.happened)];
}
