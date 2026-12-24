/**
 * What Today shows someone who cares about a person who finds it hard to let go. One thing leads:
 * whether they live together, until they have said; the visit on its day; how the last one went;
 * in the evening their look-back; then the lesson, and then their page. The rest are rows, and
 * their page is always one of them: what they planned for a day can be read all day.
 */
import { courseOrder, currentLesson, dayStatus } from "../course";
import type { Lesson } from "../course";
import { isEvening } from "../today/evening";
import { mayOffer } from "../today/offered";
import { journalDateFor } from "../time";
import type { Data, DateKey, Ms } from "../types";
import { asksLiveTogether, livesTogether } from "./together";
import { ownIsDue } from "./parts";
import { fightMayBeClose, visitPage, visitStage } from "./visit";
import type { VisitStage } from "./visit";

/** `when` is null while no day is on their page, and for two who live together. */
interface TheirPage {
  kind: "visit";
  stage: VisitStage;
  when: DateKey | null;
}
interface LookBack {
  kind: "lookBack";
  date: DateKey;
}
export type SupporterLead<D> =
  | { kind: "liveTogether" }
  | TheirPage
  | { kind: "after" }
  /** The time of their page is over. It is a row, and this offers the next one. */
  | { kind: "newPage" }
  | LookBack
  | { kind: "lesson"; day: D; started: boolean };
export type SupporterRow<D> =
  /** `days`: the evenings they have looked back on. */
  | { kind: "fight" | "throwing" | "say" | "home" | "days" }
  | TheirPage
  | LookBack
  | { kind: "lesson"; day: D; started: boolean }
  /** Something of their own waits, in the other part. */
  | { kind: "own" }
  /** Today's lesson is read. This one is suggested tomorrow, and open now. */
  | { kind: "next"; day: D };

export interface SupporterPlan<D> {
  lead: SupporterLead<D>;
  rows: SupporterRow<D>[];
}

/**
 * The day to look back on, when Today offers it to them: in the evening, while it isn't written,
 * and not for a week after an X. The same hours and the same X as for everybody else.
 */
export function theirLookBack(data: Data, now: Ms): DateKey | null {
  const date = journalDateFor(now);
  if (!isEvening(data, now) || data.reflections[date]) return null;
  const action = { kind: "lookBack", route: `/reflect/${date}`, date, started: false } as const;
  return mayOffer(data, action, date) ? date : null;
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
  const page: TheirPage = { kind: "visit", stage, when: visitPage(data).when || null };
  const date = theirLookBack(data, now);
  const evening = date === null ? null : { kind: "lookBack" as const, date };
  const next = current
    ? undefined
    : courseOrder(data, days, "supporter", today).find(
        (day) => dayStatus(data, days, "supporter", day.id, today) === "tomorrow",
      );

  const lead = ((): SupporterLead<D> => {
    if (asksLiveTogether(data)) return { kind: "liveTogether" };
    if (stage === "after") return { kind: "after" };
    // A week lasts for days, so what is new today goes before it.
    if (stage === "today" && !livesTogether(data)) return page;
    return evening || lesson || (stage === "over" ? { kind: "newPage" } : page);
  })();
  const rows: (SupporterRow<D> | null | false | undefined)[] = [
    fightMayBeClose(data, now) && { kind: "fight" },
    // Until they have said, nobody knows whether an empty page is for a visit or for a week.
    (stage !== "none" || !asksLiveTogether(data)) && page,
    ownIsDue(data, now) && { kind: "own" },
    evening,
    lesson,
    next && { kind: "next", day: next },
    { kind: "throwing" },
    { kind: "say" },
    { kind: "home" },
    Object.keys(data.reflections).length > 0 && { kind: "days" },
  ];
  return { lead, rows: rows.filter((row) => !!row).filter((row) => row !== lead) };
}
