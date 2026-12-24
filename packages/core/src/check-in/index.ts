/**
 * The monthly self-check (S10). Five questions of our own, 0 (easiest) to 4 (hardest). The person
 * sees change over months in words: never a total, a label or a cut-off.
 */
import { list, profileOf, put } from "../data";
import { whenEnough } from "../insights/pattern";
import type { Pattern } from "../insights/pattern";
import { addDays, daysBetween, journalDateFor } from "../time";
import type { Change, CheckIn, CheckInQuestionId, Data, DateKey, HabitKey, Ms } from "../types";

export const CHECK_IN_QUESTIONS: readonly CheckInQuestionId[] = [
  "space",
  "lettingGo",
  "bringingIn",
  "distress",
  "life",
];
export type CheckInAnswer = 0 | 1 | 2 | 3 | 4;

/** Four weeks, so it falls on the same weekday each time. The first one waits as long: it asks about a month. */
const EVERY_DAYS = 28;
/** Checks closer together than this say nothing about months. A guess (P11). */
const APART_DAYS = 14;
const MIN_CHECKS = 3;
/** One step on a five-step scale is ordinary up and down. Two is a change. A guess (P11). */
const REAL_CHANGE = 2;
const HIGH = 3;

/** Every check-in, oldest first. At most one a day. */
export function checkInsOf(data: Data): CheckIn[] {
  return list(data, "checkIns").sort((a, b) => (a.journalDate < b.journalDate ? -1 : 1));
}

/**
 * Doing it again on the same day replaces that day's answers. To change a check from another day,
 * give its date: it stays the check of that day.
 */
export function saveCheckIn(
  data: Data,
  input: { answers: CheckIn["answers"]; note: string },
  now: Ms,
  id: DateKey = journalDateFor(now),
): Change[] {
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
  return addDays(journalDateFor(onrampDoneAt), EVERY_DAYS);
}

/** Whether to offer it. The check itself is always open. */
export function checkInDue(data: Data, today: DateKey): boolean {
  const on = checkInDueOn(data);
  return on !== null && on <= today;
}

export type CheckInChange = "easier" | "same" | "harder";

/** One question, as they answered it then and now. */
export interface CheckInAnswerChange {
  id: CheckInQuestionId;
  from: CheckInAnswer;
  to: CheckInAnswer;
  change: CheckInChange;
}

/**
 * The latest check next to the one before it, from the second one on. Every answer that is another
 * one counts, also by one step: it is shown as what they said, not as a verdict. Null while there is
 * only one, or while they lie too close together.
 */
export function checkInChanges(
  data: Data,
): { since: DateKey; latest: DateKey; questions: CheckInAnswerChange[] } | null {
  const all = checkInsOf(data);
  const last = all.at(-1);
  const before =
    last && all.filter((c) => daysBetween(c.journalDate, last.journalDate) >= APART_DAYS).at(-1);
  if (!last || !before) return null;
  return {
    since: before.journalDate,
    latest: last.journalDate,
    questions: beside(before, last),
  };
}

const beside = (before: CheckIn, last: CheckIn): CheckInAnswerChange[] =>
  CHECK_IN_QUESTIONS.map((id) => {
    const from = before.answers[id];
    const to = last.answers[id];
    return { id, from, to, change: to < from ? "easier" : to > from ? "harder" : "same" };
  });

/**
 * What else moved: since the last time, when that wasn't long before, and since the first. Only the
 * answers that are another one, and nothing of the check that `checkInChanges` already shows.
 */
export function checkInAlso(data: Data): { since: DateKey; questions: CheckInAnswerChange[] }[] {
  const shown = checkInChanges(data);
  if (!shown) return [];
  const all = checkInsOf(data);
  const last = all.at(-1)!;
  return [...new Set([all.at(-2)!, all[0]!])]
    .filter((before) => before.journalDate !== shown.since)
    .map((before) => ({
      since: before.journalDate,
      questions: beside(before, last).filter((q) => q.change !== "same"),
    }))
    .filter((also) => also.questions.length > 0);
}

export interface CheckInSays {
  changed: NonNullable<ReturnType<typeof checkInChanges>>;
  /** With something harder than last time: what is easier than at the start, to stand over it. */
  better: ReturnType<typeof checkInAlso>[number] | null;
  /** What else moved, without what is said above it already. */
  also: ReturnType<typeof checkInAlso>;
}

/**
 * The page after a check. In a month when something got harder, what has got better since the start
 * comes first: it is as true, and it was at the very end. Null when there is nothing to hold it to.
 */
export function checkInSays(data: Data): CheckInSays | null {
  const changed = checkInChanges(data);
  if (!changed) return null;
  const all = checkInAlso(data);
  const harder = changed.questions.flatMap((q) => (q.change === "harder" ? q.id : []));
  if (!harder.length) return { changed, better: null, also: all };
  const only = ({ since, questions }: CheckInSays["also"][number], ids: CheckInQuestionId[]) => ({
    since,
    questions: questions.filter((q) => ids.includes(q.id)),
  });
  const start = all.find(({ since }) => since === checkInsOf(data)[0]!.journalDate);
  const easier = start?.questions.flatMap((q) => (q.change === "easier" ? q.id : [])) ?? [];
  const also = all.map((part) => {
    const said = [...harder, ...(part === start ? easier : [])];
    return only(
      part,
      CHECK_IN_QUESTIONS.filter((id) => !said.includes(id)),
    );
  });
  return {
    changed,
    better: start && easier.length ? only(start, easier) : null,
    also: also.filter((part) => part.questions.length > 0),
  };
}

/** The habit that has most to do with a question. */
const HABIT_FOR: Partial<Record<CheckInQuestionId, HabitKey>> = {
  bringingIn: "pause",
  lettingGo: "sort",
  space: "place",
};

/**
 * A habit they called settled, when their latest check says that it got harder since one of the
 * checks shown beside it. Theirs to take up again or not: this changes nothing.
 */
export function settledButHarder(data: Data): HabitKey | null {
  const { settled = [] } = profileOf(data);
  const moved = [checkInChanges(data), ...checkInAlso(data)].flatMap((c) => c?.questions ?? []);
  const harder = moved.flatMap((q) => (q.change === "harder" ? (HABIT_FOR[q.id] ?? []) : []));
  return harder.find((habit) => settled.includes(habit)) ?? null;
}

export interface CheckInTrend {
  since: DateKey;
  latest: DateKey;
  /** Oldest first, for a chart of one question at a time. Never added together. */
  points: { journalDate: DateKey; answers: CheckIn["answers"] }[];
  questions: CheckInAnswerChange[];
}

/**
 * The latest check-in against the first. Small changes count as no change. It needs three checks that
 * lie apart, because three in one hard week say nothing about months.
 */
export function checkInTrend(data: Data): Pattern<CheckInTrend> {
  const all = checkInsOf(data);
  let latest: DateKey | null = null;
  const apart = all.filter(({ journalDate }) => {
    if (latest && daysBetween(latest, journalDate) < APART_DAYS) return false;
    latest = journalDate;
    return true;
  }).length;
  return whenEnough("checks", apart, MIN_CHECKS, () => {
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

/** "Heavy on some days", "Some weeks more than others". */
const MIDDLE = 2;

/**
 * Reasons to point to Help after a check-in: distress or everyday life is hard now, or it is not
 * light and harder than last time or than the first time. Needs no minimum: this is about today.
 */
export function checkInWorry(data: Data): ("distress" | "life")[] {
  const all = checkInsOf(data);
  const last = all.at(-1);
  if (!last) return [];
  const earlier = [all[0]!, all.at(-2) ?? last];
  return (["distress", "life"] as const).filter(
    (id) =>
      last.answers[id] >= HIGH ||
      (last.answers[id] >= MIDDLE && earlier.some((c) => last.answers[id] > c.answers[id])),
  );
}
