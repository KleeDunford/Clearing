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
import type { Change, Data, DateKey, Ms } from "../types";
import {
  blankDay,
  draftReflection,
  isForAnother,
  isShort,
  REFLECT_STEPS,
  reflectSteps,
  saveReflection,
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
type Kept = UnfinishedDay & { at: Ms };

const allOf = (data: Data) => draftOf<Record<DateKey, Kept>>(data, "lookBack") ?? {};

export const unfinishedDay = (data: Data, date: DateKey): UnfinishedDay | null =>
  allOf(data)[date] ?? null;

const keepAll = (data: Data, days: Record<DateKey, Kept>, now: Ms) =>
  Object.keys(days).length ? keepDraft(data, "lookBack", days, now) : dropDraft(data, "lookBack");

/** Keeps what is there so far. Null lets it go, and the other days stay as they are. */
export function keepUnfinished(
  data: Data,
  date: DateKey,
  day: UnfinishedDay | null,
  now: Ms,
): Change[] {
  const { [date]: _before, ...others } = allOf(data);
  return keepAll(data, day ? { ...others, [date]: { ...day, at: now } } : others, now);
}

/** Which look-back is theirs: see `reflectSteps`. */
export const lookBackFor = (data: Data): StepsFor => ({
  short: isShort(data),
  forAnother: isForAnother(data),
});

/** What to open a day with: the words left half-way if there are any, and what the day has added since. */
export function openLookBack(data: Data, date: DateKey, now: Ms): UnfinishedDay {
  const fresh = draftReflection(data, date, now);
  const half = unfinishedDay(data, date);
  if (!half) {
    const step = reflectSteps(fresh, lookBackFor(data))[0]!;
    return { base: fresh, draft: fresh, step, seen: [step] };
  }
  const draft = joinDay(half.base ?? blankDay(date), half.draft, fresh);
  return { base: fresh, draft, step: half.step, seen: half.seen ?? REFLECT_STEPS };
}

/**
 * Saves what was left unfinished on days that have closed, with the reward every look-back has, and
 * what belongs to a day that was saved meanwhile, in another tab. Run at the start and whenever the
 * day turns over. Running it again does nothing, and two tabs that both run it write the same.
 * `writing` is a day they are on this minute: that one can wait.
 */
export function closeLookBacks(data: Data, now: Ms, writing: DateKey | null = null): Change[] {
  const yesterday = addDays(journalDateFor(now), -1);
  const closed = Object.entries(allOf(data)).filter(
    ([date]) => (date < yesterday || !!data.reflections[date]) && date !== writing,
  );
  if (!closed.length) return [];
  const all: Change[] = [];
  let after = data;
  const add = (changes: Change[]) => {
    all.push(...changes);
    after = applyChanges(after, changes);
  };
  for (const [date, { draft, base = blankDay(date), seen = REFLECT_STEPS, at }] of closed.sort()) {
    add(
      saveReflection(after, draft, at, { base: baseWithoutLosses(base, draft), seen, paidAt: now }),
    );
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
    if (unfinishedDay(data, date)) return [{ date, state: "unfinished" }];
    if (date < began || (date === today && !isEvening(data, now))) return [];
    return [{ date, state: "blank" }];
  });
}
