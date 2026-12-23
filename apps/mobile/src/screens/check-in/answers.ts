import { CHECK_IN_QUESTIONS, draftOf, dropDraft, keepDraft } from "@clearing/core";
import type { CheckIn, CheckInAnswer, CheckInQuestionId, Data, DateKey } from "@clearing/core";
import { commit, store } from "@/data";
import { now } from "@/services/clock";

/** A check on its way: what is kept when someone stops half-way. */
export interface CheckInDraft {
  step: CheckInStep;
  answers: Partial<Record<CheckInQuestionId, CheckInAnswer>>;
  note: string;
}
export type CheckInStep = CheckInQuestionId | "note";
export const STEPS: readonly CheckInStep[] = [...CHECK_IN_QUESTIONS, "note"];

export const NO_ANSWERS: CheckInDraft = { step: STEPS[0]!, answers: {}, note: "" };

export const keptAnswers = (data: Data) => draftOf<CheckInDraft>(data, "checkIn");
export const dropAnswers = (data: Data) => dropDraft(data, "checkIn");

/** Starts from what they already said that day, if they did a check that day. */
export function answersOn(data: Data, date: DateKey): CheckInDraft {
  const done = data.checkIns[date];
  return done ? { ...NO_ANSWERS, answers: done.answers, note: done.note } : NO_ANSWERS;
}

export const complete = (answers: CheckInDraft["answers"]): answers is CheckIn["answers"] =>
  CHECK_IN_QUESTIONS.every((id) => answers[id] !== undefined);

const PAUSE_MS = 400;

/** Keeps the draft. An answer is kept at once; typing waits for a pause, not a save per letter. */
export function createKeeper() {
  let waiting: { draft: CheckInDraft; timer: ReturnType<typeof setTimeout> } | null = null;
  const cancel = () => {
    if (waiting) clearTimeout(waiting.timer);
    waiting = null;
  };
  const flush = () => {
    if (!waiting) return;
    const { draft } = waiting;
    cancel();
    void commit(keepDraft(store.getData(), "checkIn", draft, now()));
  };
  return {
    keep(draft: CheckInDraft, typing = false) {
      cancel();
      waiting = { draft, timer: setTimeout(flush, PAUSE_MS) };
      if (!typing) flush();
    },
    /** Keeps now whatever is still waiting: call it when they leave. */
    flush,
    cancel,
  };
}
