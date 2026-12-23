/**
 * The monthly self-check (S10). Five questions of our own, 0 (easiest) to 4 (hardest). The person
 * sees change over months in words: never a total, a label or a cut-off.
 */
import { list, profileOf, put } from "../data";
import { whenEnough } from "../insights/pattern";
import type { Pattern } from "../insights/pattern";
import { addDays, journalDateFor } from "../time";
import type { Change, CheckIn, CheckInQuestionId, Data, DateKey, Ms } from "../types";

export const CHECK_IN_QUESTIONS: readonly CheckInQuestionId[] = [
  "space",
  "lettingGo",
  "bringingIn",
  "distress",
  "life",
];
export type CheckInAnswer = 0 | 1 | 2 | 3 | 4;

/** Four weeks, so it falls on the same weekday each time. */
const EVERY_DAYS = 28;
/** The first one waits a week, so the first days stay about the evening look-back. */
const FIRST_AFTER_DAYS = 7;
const MIN_MONTHS = 3;
/** One step on a five-step scale is ordinary up and down. Two is a change. A guess (P11). */
const REAL_CHANGE = 2;
const HIGH = 3;

/** Every check-in, oldest first. At most one a day. */
export function checkInsOf(data: Data): CheckIn[] {
  return list(data, "checkIns").sort((a, b) => (a.journalDate < b.journalDate ? -1 : 1));
}

/** Doing it again on the same day replaces that day's answers. */
export function saveCheckIn(
  data: Data,
  input: { answers: CheckIn["answers"]; note: string },
  now: Ms,
): Change[] {
  const id = journalDateFor(now);
  return [
    put("checkIns", {
      id,
      journalDate: id,
      answers: input.answers,
      note: input.note.trim(),
      createdAt: data.checkIns[id]?.createdAt ?? now,
      updatedAt: now,
    }),
  ];
}

/** The day the next one is due. Null for a support person and before the welcome is done. */
export function checkInDueOn(data: Data): DateKey | null {
  const { audience, onrampDoneAt } = profileOf(data);
  if (audience !== "me" || onrampDoneAt === null) return null;
  const last = checkInsOf(data).at(-1);
  if (last) return addDays(last.journalDate, EVERY_DAYS);
  return addDays(journalDateFor(onrampDoneAt), FIRST_AFTER_DAYS);
}

/** Whether to offer it. The check itself is always open. */
export function checkInDue(data: Data, today: DateKey): boolean {
  const on = checkInDueOn(data);
  return on !== null && on <= today;
}

export type CheckInChange = "easier" | "same" | "harder";

export interface CheckInTrend {
  since: DateKey;
  latest: DateKey;
  /** Oldest first, for a chart of one question at a time. Never added together. */
  points: { journalDate: DateKey; answers: CheckIn["answers"] }[];
  questions: {
    id: CheckInQuestionId;
    from: CheckInAnswer;
    to: CheckInAnswer;
    change: CheckInChange;
  }[];
}

/**
 * The latest check-in against the first. Small changes count as no change. It needs checks in three
 * different months, because three in one hard week say nothing about months.
 */
export function checkInTrend(data: Data): Pattern<CheckInTrend> {
  const all = checkInsOf(data);
  const months = new Set(all.map((c) => c.journalDate.slice(0, 7))).size;
  return whenEnough("checks", months, MIN_MONTHS, () => {
    const first = all[0]!;
    const last = all[all.length - 1]!;
    return {
      since: first.journalDate,
      latest: last.journalDate,
      points: all.map(({ journalDate, answers }) => ({ journalDate, answers })),
      questions: CHECK_IN_QUESTIONS.map((id) => {
        const from = first.answers[id];
        const to = last.answers[id];
        const by = to - from;
        const change = by >= REAL_CHANGE ? "harder" : by <= -REAL_CHANGE ? "easier" : "same";
        return { id, from, to, change };
      }),
    };
  });
}

/**
 * Reasons to point to Help after a check-in: distress or everyday life is hard now, or clearly
 * harder than last time or than the first time. Needs no minimum: this is about today.
 */
export function checkInWorry(data: Data): ("distress" | "life")[] {
  const all = checkInsOf(data);
  const last = all.at(-1);
  if (!last) return [];
  const earlier = [all[0]!, all.at(-2) ?? last];
  return (["distress", "life"] as const).filter(
    (id) =>
      last.answers[id] >= HIGH ||
      earlier.some((c) => last.answers[id] - c.answers[id] >= REAL_CHANGE),
  );
}
