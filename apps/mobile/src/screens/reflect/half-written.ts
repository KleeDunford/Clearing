/**
 * A look-back that was left before it was saved: a phone call, a closed page, a flat battery.
 * Opening the same day again goes on where they were, with every word still there. One is kept
 * for each day that can still be written, so last night's and tonight's never replace each other.
 */
import {
  applyChanges,
  canReflectOn,
  draftOf,
  draftReflection,
  dropDraft,
  keepDraft,
  put,
} from "@clearing/core";
import type { Change, Data, DateKey, Ms, ReflectionDraft, ReflectStep } from "@clearing/core";

interface Half {
  draft: ReflectionDraft;
  step: ReflectStep;
  at: Ms;
}

const halves = (data: Data) => draftOf<Record<DateKey, Half>>(data, "lookBack") ?? {};

/** Keeps what is there so far, or with `half` null lets it go. Days that have closed go too. */
export function keepHalf(
  data: Data,
  date: DateKey,
  half: { draft: ReflectionDraft; step: ReflectStep } | null,
  now: Ms,
): Change[] {
  const kept = Object.entries(halves(data)).filter(([d]) => d !== date && canReflectOn(d, now));
  if (half) kept.push([date, { ...half, at: now }]);
  return kept.length
    ? keepDraft(data, "lookBack", Object.fromEntries(kept), now)
    : dropDraft(data, "lookBack");
}

/** What to open with: the words left half-way if there are any, and what the day has added since. */
export function openLookBack(data: Data, date: DateKey, now: Ms) {
  const fresh = draftReflection(data, date, now);
  const half = halves(data)[date];
  if (!half) return { fresh, draft: fresh, step: "cameIn" as ReflectStep };
  const stamps = { createdAt: half.at, updatedAt: half.at };
  const withHalf = applyChanges(data, [put("reflections", { ...half.draft, ...stamps })]);
  return { fresh, draft: draftReflection(withHalf, date, now), step: half.step };
}
