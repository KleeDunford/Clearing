/**
 * A look-back that was left before it was saved: a phone call, a closed page, a flat battery.
 * Opening the same day again goes on where they were, with every word still there. One is kept for
 * each day, so last night's and tonight's never replace each other. When its day closes it is saved
 * as it is: nobody has to come back for their words not to be lost.
 *
 * A day that has been saved once is never unfinished again: what is written on it is part of it as
 * it is typed (E22).
 */
import { applyChanges, draftOf, dropDraft, keepDraft, profileOf, remove } from "../data";
import { addDays, journalDateFor } from "../time";
import { isEvening } from "../today";
import type { Change, Data, DateKey, Id, Ms } from "../types";
import {
  answerWithLines,
  askedAgain,
  asAnswered,
  blankDay,
  differOn,
  draftReflection,
  isForAnother,
  isShort,
  REFLECT_STEPS,
  reflectSteps,
  saveReflection,
  withoutThings,
} from "./day";
import type { ReflectStep, StepsFor } from "./day";
import { baseWithoutLosses, joinDay } from "./join";
import type { ReflectionDraft } from "./join";
import { keepLeftOff } from "./left-days";

export interface UnfinishedDay {
  draft: ReflectionDraft;
  /** The day as it was when they opened it, so that saving can tell what they changed. */
  base: ReflectionDraft;
  /** Where they were. */
  step: ReflectStep;
  /** The steps they have been shown. What the app filled in on another one isn't theirs yet. */
  seen: readonly ReflectStep[];
}
/** `at`: when they last wrote, while the day was open. */
export type KeptDay = UnfinishedDay & { at: Ms };

/** Every day that was started and isn't saved. */
export const unfinishedDays = (data: Data): Readonly<Record<DateKey, KeptDay>> =>
  draftOf<Record<DateKey, KeptDay>>(data, "lookBack") ?? {};

export const unfinishedDay = (data: Data, date: DateKey): UnfinishedDay | null =>
  unfinishedDays(data)[date] ?? null;

const keepAll = (data: Data, days: Record<DateKey, KeptDay>, now: Ms) =>
  Object.keys(days).length ? keepDraft(data, "lookBack", days, now) : dropDraft(data, "lookBack");

/**
 * Keeps what is there so far, and what it says has left or hasn't (`answerWithLines`): that is known
 * everywhere at once, not first when the day is saved. Null lets it go, and the other days stay as
 * they are.
 */
export function keepUnfinished(
  data: Data,
  date: DateKey,
  day: UnfinishedDay | null,
  now: Ms,
): Change[] {
  const { [date]: before, ...others } = unfinishedDays(data);
  if (!day) return keepAll(data, others, now);
  const was = asAnswered(data, before?.draft ?? day.base);
  const answers = answerWithLines(data, date, { was, is: day.draft }, now);
  const after = applyChanges(data, answers);
  const again = askedAgain(after, day.base, day.draft);
  const base = withoutThings(day.base, again);
  const draft = withoutThings(asAnswered(after, day.draft), again);
  const kept = { ...day, base, draft, at: now };
  return [...answers, ...keepAll(after, { ...others, [date]: kept }, now)];
}

/** Which look-back is theirs: see `reflectSteps`. */
export const lookBackFor = (data: Data): StepsFor => ({
  short: isShort(data),
  forAnother: isForAnother(data),
});

/** What to open a day with: the words left half-way if there are any, and what the day has added since. */
export function openLookBack(data: Data, date: DateKey, now: Ms): UnfinishedDay {
  const half = unfinishedDay(data, date);
  const was = asAnswered(data, half?.base ?? blankDay(date));
  // Somebody's own evening, begun on the other side of the app, waits as it is behind this page.
  const fresh =
    half && isForAnother(data) && !data.reflections[date] ? was : draftReflection(data, date, now);
  if (!half) {
    const step = reflectSteps(fresh, lookBackFor(data))[0]!;
    return { base: fresh, draft: fresh, step, seen: [step] };
  }
  const draft = joinDay(was, asAnswered(data, half.draft), fresh);
  const base = withoutLines(fresh, was, half.draft);
  const steps = reflectSteps(draft, lookBackFor(data));
  const step = steps.includes(half.step) ? half.step : stepInstead(steps, half.step, base, draft);
  return { base, draft, step, seen: half.seen ?? REFLECT_STEPS };
}

/** The page they were on isn't in this look-back: the first one here that has something they wrote. */
function stepInstead(
  steps: readonly ReflectStep[],
  was: ReflectStep,
  base: ReflectionDraft,
  draft: ReflectionDraft,
): ReflectStep {
  // After a hard day there is no question for a kinder thought. They were at the end.
  if (was === "thought") return steps.at(-1)!;
  return steps.find((step) => differOn([step], base, draft)) ?? steps[0]!;
}

/** Whether this look-back has anything on its pages that they left there and haven't saved. */
export function isBegun(data: Data, date: DateKey): boolean {
  const half = unfinishedDay(data, date);
  if (!half || !isForAnother(data)) return !!half;
  return differOn(["family"], half.base ?? blankDay(date), half.draft);
}

/**
 * The day without what they wrote on these pages. What they had put on the list is taken back with
 * it. What was begun on the other side of the app isn't on them, and stays.
 */
export function startOver(
  data: Data,
  { base, draft }: Pick<UnfinishedDay, "base" | "draft">,
  now: Ms,
): ReflectionDraft {
  if (!isForAnother(data)) return withoutLines(draftReflection(data, draft.id, now), base, draft);
  const { dayRating, feelings, learned } = base;
  return { ...draft, dayRating, feelings, learned };
}

/**
 * The day as the app knows it, without the lines they put on its list while it was open. Those are
 * answers already, so the day has them. They are still theirs, and starting over takes them back.
 */
function withoutLines(
  fresh: ReflectionDraft,
  base: ReflectionDraft,
  mine: ReflectionDraft,
): ReflectionDraft {
  const here = (id: Id) =>
    mine.wentOut.some((w) => w.id === id) && !base.wentOut.some((w) => w.id === id);
  return {
    ...fresh,
    wentOut: fresh.wentOut.filter((w) => !here(w.id)),
    boxIds: fresh.boxIds?.filter((id) => !here(id)),
  };
}

/**
 * Saves what was left unfinished on days that have closed, as it is true by then (`asAnswered`) and
 * with the reward every look-back has, and
 * what belongs to a day that was saved meanwhile, in another tab. Run at the start and whenever the
 * day turns over. Running it again does nothing, and two tabs that both run it write the same.
 * `writing` is a day they are on this minute: that one can wait.
 */
export function closeLookBacks(data: Data, now: Ms, writing: DateKey | null = null): Change[] {
  const yesterday = addDays(journalDateFor(now), -1);
  const closed = Object.entries(unfinishedDays(data)).filter(
    ([date]) => (date < yesterday || !!data.reflections[date]) && date !== writing,
  );
  if (!closed.length) return [];
  const all: Change[] = [];
  let after = data;
  const add = (changes: Change[]) => {
    all.push(...changes);
    after = applyChanges(after, changes);
  };
  for (const [date, half] of closed.sort()) {
    const { seen = REFLECT_STEPS, at } = half;
    const draft = asAnswered(after, half.draft);
    const base = baseWithoutLosses(asAnswered(after, half.base ?? blankDay(date)), draft);
    add(saveReflection(after, draft, at, { base, seen, paidAt: now }));
    add(keepUnfinished(after, date, null, now));
  }
  return all;
}

/** Removes one look-back, from any day. Seeds already given stay: the ledger is never touched. */
export function deleteReflection(data: Data, date: DateKey, now: Ms): Change[] {
  if (!data.reflections[date]) return [];
  const half = unfinishedDay(data, date) ? keepUnfinished(data, date, null, now) : [];
  return [remove("reflections", date), ...half, ...keepLeftOff(data, date, now)];
}

export interface OpenDay {
  date: DateKey;
  /** Started and not saved, or nothing written yet. */
  state: "unfinished" | "blank";
}

/**
 * The days that can still be written and aren't yet, newest first: today and yesterday. Today is
 * blank until evening for everyone, so it is left out until then. So is a day from before they began.
 */
export function openDays(data: Data, now: Ms): OpenDay[] {
  const today = journalDateFor(now);
  const began = journalDateFor(profileOf(data).onrampDoneAt ?? now);
  return [today, addDays(today, -1)].flatMap((date): OpenDay[] => {
    if (data.reflections[date]) return [];
    if (isBegun(data, date)) return [{ date, state: "unfinished" }];
    if (date < began || (date === today && !isEvening(data, now))) return [];
    return [{ date, state: "blank" }];
  });
}
