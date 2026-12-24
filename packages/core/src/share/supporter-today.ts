/**
 * What Today shows someone who cares about a person who finds it hard to let go. One thing leads:
 * the visit on its day, then how it went, then the lesson, then the next visit. The rest are rows.
 */
import { courseOrder, currentLesson, dayStatus } from "../course";
import type { Lesson } from "../course";
import { journalDateFor } from "../time";
import type { Data, DateKey, Ms } from "../types";
import { fightMayBeClose, visitPage, visitStage } from "./visit";

export type SupporterLead<D> =
  /** `when` is null while no day is on the page, and the page asks for one. */
  | { kind: "visit"; when: DateKey | null; isToday: boolean }
  | { kind: "after" }
  | { kind: "lesson"; day: D; started: boolean };
export type SupporterRow<D> =
  | { kind: "fight" | "visit" | "say" | "home" | "showing" }
  | { kind: "lesson"; day: D; started: boolean }
  /** Today's lesson is read. This one is suggested tomorrow, and open now. */
  | { kind: "next"; day: D };

export interface SupporterPlan<D> {
  lead: SupporterLead<D>;
  rows: SupporterRow<D>[];
}

export function supporterPlan<D extends Lesson>(
  data: Data,
  now: Ms,
  days: readonly D[],
): SupporterPlan<D> {
  const today = journalDateFor(now);
  const stage = visitStage(data, now);
  const current = currentLesson(data, days, "supporter", today);
  const lesson = current && {
    kind: "lesson" as const,
    day: current.day,
    started: current.status === "inProgress",
  };
  const planned = stage === "coming" || stage === "today";
  const visit = {
    kind: "visit" as const,
    when: (planned && visitPage(data).when) || null,
    isToday: stage === "today",
  };
  const lead: SupporterLead<D> =
    stage === "today" ? visit : stage === "after" ? { kind: "after" } : (lesson ?? visit);
  const next = current
    ? undefined
    : courseOrder(data, days, "supporter", today).find(
        (day) => dayStatus(data, days, "supporter", day.id, today) === "tomorrow",
      );
  return {
    lead,
    rows: [
      ...(fightMayBeClose(data, now) ? [{ kind: "fight" as const }] : []),
      ...(lead.kind === "lesson" ? [{ kind: "visit" as const }] : lesson ? [lesson] : []),
      ...(next ? [{ kind: "next" as const, day: next }] : []),
      { kind: "say" },
      { kind: "home" },
      { kind: "showing" },
    ],
  };
}
