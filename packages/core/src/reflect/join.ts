/**
 * One day, written in two places: a second tab, a phone and a web copy, or a look-back left open
 * while the same day was saved somewhere else. Nothing written in either is ever replaced.
 */
import type { CameIn, Reflection, WentOut } from "../types";

/** A reflection being written. `id` is its date. */
export type ReflectionDraft = Omit<Reflection, "createdAt" | "updatedAt">;

/**
 * `base` is the day as it was when they opened it, `mine` is what they made of it, and `theirs` is
 * the day as it is now. What was changed on one side counts. What was changed on both is joined.
 */
export function joinDay(
  base: ReflectionDraft,
  mine: ReflectionDraft,
  theirs: ReflectionDraft,
): ReflectionDraft {
  const one = <T>(b: T, m: T, t: T) => (m === b ? t : m);
  return {
    ...theirs,
    ...mine,
    cameIn: joinThings<CameIn>(base.cameIn, mine.cameIn, theirs.cameIn),
    wentOut: joinThings<WentOut>(base.wentOut, mine.wentOut, theirs.wentOut),
    pauseIds: joinSet(base.pauseIds, mine.pauseIds, theirs.pauseIds),
    sortIds: joinSet(base.sortIds, mine.sortIds, theirs.sortIds),
    boxIds: joinSet(base.boxIds ?? [], mine.boxIds ?? [], theirs.boxIds ?? []),
    arrived: joinThings(base.arrived ?? [], mine.arrived ?? [], theirs.arrived ?? []),
    feelings: joinSet(base.feelings, mine.feelings, theirs.feelings),
    beliefs: joinSet(base.beliefs, mine.beliefs, theirs.beliefs),
    urgesRidden: one(base.urgesRidden, mine.urgesRidden, theirs.urgesRidden),
    dayRating: one(base.dayRating, mine.dayRating, theirs.dayRating),
    learned: joinText(base.learned, mine.learned, theirs.learned),
    reframe: joinText(base.reframe, mine.reframe, theirs.reframe),
    question: mine.reframe === base.reframe ? theirs.question : mine.question,
    keepThought: one(!!base.keepThought, !!mine.keepThought, !!theirs.keepThought),
  };
}

/**
 * The same, for changes nobody pressed Save on: what was added or written stays, and what was
 * already saved isn't taken off by it.
 */
export function baseWithoutLosses(base: ReflectionDraft, mine: ReflectionDraft): ReflectionDraft {
  const both = <T extends { id: string }>(b: T[], m: T[]) =>
    b.filter((thing) => m.some((x) => x.id === thing.id));
  return {
    ...base,
    cameIn: both(base.cameIn, mine.cameIn),
    wentOut: both(base.wentOut, mine.wentOut),
    arrived: both(base.arrived ?? [], mine.arrived ?? []),
    feelings: base.feelings.filter((f) => mine.feelings.includes(f)),
    beliefs: base.beliefs.filter((b) => mine.beliefs.includes(b)),
    dayRating: mine.dayRating === null ? null : base.dayRating,
    learned: mine.learned.trim() ? base.learned : mine.learned,
    reframe: mine.reframe.trim() ? base.reframe : mine.reframe,
  };
}

function joinThings<T extends { id: string }>(base: T[], mine: T[], theirs: T[]): T[] {
  const find = (things: T[], id: string) => things.find((x) => x.id === id);
  const same = (a: T | undefined, b: T | undefined) => JSON.stringify(a) === JSON.stringify(b);
  const kept = theirs.flatMap((t) => {
    const [b, m] = [find(base, t.id), find(mine, t.id)];
    // In the base and gone from mine: they took it off.
    if (!m) return b ? [] : [t];
    return [same(b, m) ? t : m];
  });
  const added = mine.filter((m) => {
    if (find(theirs, m.id)) return false;
    const b = find(base, m.id);
    // Taken off on the other side, and untouched on this one.
    return !b || !same(b, m);
  });
  return [...kept, ...added];
}

function joinSet<T>(base: readonly T[], mine: readonly T[], theirs: readonly T[]): T[] {
  const added = mine.filter((x) => !base.includes(x) && !theirs.includes(x));
  return [...theirs.filter((x) => mine.includes(x) || !base.includes(x)), ...added];
}

function joinText(base: string, mine: string, theirs: string): string {
  const [b, m, t] = [base.trim(), mine.trim(), theirs.trim()];
  if (m === b) return theirs;
  if (t === b || m.includes(t)) return mine;
  return t.includes(m) ? theirs : `${t}\n${m}`;
}
