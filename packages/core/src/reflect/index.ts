/**
 * The evening look-back: the one daily habit. It starts from what the app already knows about the
 * day, a quiet day takes one tap, and every day earns the same whatever was in it (I1, P12).
 */
import { applyChanges, list, put, remove } from "../data";
import { rewardReflection } from "../glade";
import { decidedOn } from "../pause/decided";
import { ownReframes } from "../reframes";
import { addDays, journalDateFor } from "../time";
import { lineFor } from "../today";
import type {
  Belief,
  CameIn,
  Change,
  Data,
  DateKey,
  MaybeBox,
  Ms,
  PauseRecord,
  Reflection,
  SortSession,
  WayOut,
  WentOut,
} from "../types";

/** A reflection being written. `id` is its date. */
export type ReflectionDraft = Omit<Reflection, "createdAt" | "updatedAt">;

export type ReflectStep = "cameIn" | "wentOut" | "felt" | "thought" | "day";

/** Today and yesterday can be written or changed. Older days can be read. */
export function canReflectOn(date: DateKey, now: Ms): boolean {
  const today = journalDateFor(now);
  return date === today || date === addDays(today, -1);
}

/* ------------------------------------------------------------------- draft */

const blank = (date: DateKey): ReflectionDraft => ({
  id: date,
  cameIn: [],
  wentOut: [],
  pauseIds: [],
  sortIds: [],
  urgesRidden: 0,
  feelings: [],
  beliefs: [],
  reframe: "",
  learned: "",
  dayRating: null,
});

/**
 * The saved look-back for a date, or a new one, plus anything from that day it does not have yet.
 * What the person took off the list stays off: `pauseIds` and `sortIds` remember what was already
 * brought in, and a Maybe box is brought in once, if it was let go after the last save.
 */
export function draftReflection(data: Data, date: DateKey, now: Ms): ReflectionDraft {
  const saved = data.reflections[date];
  const draft: ReflectionDraft = saved ? { ...saved } : blank(date);
  if (!canReflectOn(date, now)) return draft;

  // Something settled on one day and looked back on once is not brought in again on another.
  const others = list(data, "reflections").filter((r) => r.id !== date);
  const pausesSeen = new Set([...draft.pauseIds, ...others.flatMap((r) => r.pauseIds)]);
  const pilesSeen = new Set(others.flatMap((r) => r.wentOut.map((w) => w.sortId)));
  const left = (s: SortSession) => leftOn(s) === date && !pilesSeen.has(s.id);

  const pauses = list(data, "pauses").filter((p) => endedOn(p) === date && !pausesSeen.has(p.id));
  const sorts = list(data, "sorts").filter(
    (s) => (s.journalDate === date || left(s)) && !draft.sortIds.includes(s.id),
  );
  const came = pauses.filter((p) => p.outcome === "took" || p.waitResult === "took");
  const ridden = pauses.filter((p) => p.outcome === "left" || p.waitResult === "left");
  const went = sorts.filter(left);
  const boxes = list(data, "maybeBoxes").filter(
    (b) =>
      b.outcome === "letGo" &&
      b.revisitedAt !== null &&
      b.revisitedAt > (saved?.updatedAt ?? 0) &&
      journalDateFor(b.revisitedAt) === date &&
      // Answered again since: the line is there already.
      !draft.wentOut.some((w) => w.id === boxLine(b)),
  );
  const seen: Belief[] = beliefsIntroduced(data)
    ? [...pauses.flatMap((p) => p.beliefs), ...sorts.flatMap((s) => s.beliefs)]
    : [];

  return {
    ...draft,
    cameIn: [...draft.cameIn, ...came.map(cameInFrom)],
    wentOut: [...draft.wentOut, ...went.map(wentOutFrom), ...boxes.map(boxWentOut)],
    pauseIds: [...draft.pauseIds, ...pauses.map((p) => p.id)],
    sortIds: [...draft.sortIds, ...sorts.map((s) => s.id)],
    urgesRidden: draft.urgesRidden + ridden.length,
    beliefs: [...new Set([...draft.beliefs, ...seen])],
  };
}

/** The day a Pause was settled. Null while something is still waiting. */
function endedOn(p: PauseRecord): DateKey | null {
  if (p.outcome !== "waiting") return p.journalDate;
  return p.waitResult ? decidedOn(p) : null;
}

/** The day a let-go pile left. One planned for the day of the sort counts as gone; later waits. */
function leftOn(s: SortSession): DateKey | null {
  if (!s.letGoPlan) return s.counts?.letGo ? s.journalDate : null;
  if (s.letGoPlan.done) return journalDateFor(s.updatedAt);
  return s.letGoPlan.when === s.journalDate ? s.journalDate : null;
}

const cameInFrom = (p: PauseRecord): CameIn => ({
  id: `pause:${p.id}`,
  what: p.item,
  route: p.route,
  pauseId: p.id,
});
const wentOutFrom = (s: SortSession): WentOut => ({
  id: `sort:${s.id}`,
  what: s.area,
  way: s.letGoPlan?.way ?? likelyWay(s),
  sortId: s.id,
});

/** A pile that was to leave that day, and nobody has said it did. The list says so next to it. */
export const isPlanned = (data: Data, { sortId }: WentOut): boolean =>
  data.sorts[sortId ?? ""]?.letGoPlan?.done === false;

/**
 * What a line on the "went out" list goes by. A sort and a Maybe box are filled in under the name
 * of a place, and the hall closet didn't leave the house: things from it did. Words the person
 * wrote themselves, and the one thing of a first try, are the thing itself.
 */
export function pileOf(data: Data, { id, what, sortId }: WentOut): "sort" | "maybeBox" | null {
  const sort = data.sorts[sortId ?? ""];
  if (sort) return !sort.firstTry && sort.area === what ? "sort" : null;
  const box = Object.values(data.maybeBoxes).find((b) => boxLine(b) === id);
  return box?.label === what ? "maybeBox" : null;
}

const boxLine = (b: MaybeBox) => `maybe:${b.id}`;
const boxWentOut = (b: MaybeBox): WentOut => ({
  id: boxLine(b),
  what: b.label,
  way: "donate",
  sortId: null,
});

/** A starting point the person can change. The first try is something small, like a receipt. */
function likelyWay({ category, firstTry }: SortSession): WayOut {
  if (firstTry || category === "rubbish" || category === "expiredFood") return "bin";
  return category === "packaging" || category === "junkMail" || category === "papers"
    ? "recycle"
    : "donate";
}

/* ------------------------------------------------------------------- steps */

/**
 * The steps for this day. The tap on "nothing came in, nothing went out" saves the day as it is, so
 * it really is one tap. The one question left is then how the day was (`quiet`), and answering it
 * saves again. `short` is the person's own setting. Every step can save and stop.
 */
export function reflectSteps(
  draft: ReflectionDraft,
  { quiet = false, short = false }: { quiet?: boolean; short?: boolean } = {},
): readonly ReflectStep[] {
  if (quiet && isQuiet(draft)) return ["cameIn", "day"];
  return short ? ["cameIn", "wentOut", "day"] : ["cameIn", "wentOut", "felt", "thought", "day"];
}

/** Nothing came in and nothing went out. The one-tap answer is offered when this is true. */
export function isQuiet(draft: ReflectionDraft): boolean {
  return !draft.cameIn.length && !draft.wentOut.length;
}

/** Look-backs before belief tags appear for someone who hasn't reached that lesson. A guess. */
const LOOK_BACKS_BEFORE_BELIEFS = 7;
const BELIEFS_LESSON = "me-3";

/** The four kinds of reason stay out of sight until they have been explained. */
export function beliefsIntroduced(data: Data): boolean {
  return (
    Boolean(data.course[BELIEFS_LESSON]?.completedAt) ||
    Object.keys(data.reflections).length >= LOOK_BACKS_BEFORE_BELIEFS
  );
}

/** That day's latest practice where they both guessed and rated the end, to show next to it. */
export function guessAndEnd(
  data: Data,
  draft: ReflectionDraft,
): { guess: number; end: number } | null {
  const rated = draft.sortIds.flatMap((id) => {
    const s = data.sorts[id];
    return s && s.journalDate === draft.id && s.predicted !== null && s.end !== null
      ? [{ guess: s.predicted, end: s.end }]
      : [];
  });
  return rated.at(-1) ?? null;
}

/**
 * Something kind they wrote on another day or put in their notebook, to read again tonight.
 * A different one each evening, as far as there are any. Null before they have written one.
 */
export function pastThought(data: Data, date: DateKey): { text: string; on: DateKey } | null {
  const notes = [
    ...list(data, "reflections").map((r) => ({ text: r.reframe, on: r.id })),
    ...ownReframes(data).map((w) => ({ text: w.text, on: journalDateFor(w.createdAt) })),
  ].filter((note) => note.text && note.on !== date);
  const [first, ...rest] = notes;
  return first ? lineFor([first, ...rest], date) : null;
}

/* ------------------------------------------------------------------ saving */

/**
 * Saves the look-back and its reward together. A let-go pile on the "went out" list is marked as
 * gone, so Today doesn't ask about it again. Someone who stops on the first step never saw that
 * list, so a pile that was only planned is left off, and Today asks. Returns nothing for a day
 * that is read-only.
 */
export function saveReflection(
  data: Data,
  draft: ReflectionDraft,
  now: Ms,
  stoppedAt: ReflectStep = "day",
): Change[] {
  if (!canReflectOn(draft.id, now)) return [];
  const wentOut =
    stoppedAt === "cameIn" ? draft.wentOut.filter((w) => !isPlanned(data, w)) : draft.wentOut;
  const tidy = <T extends { what: string }>(items: T[]) =>
    items.map((item) => ({ ...item, what: item.what.trim() }));
  const record: Reflection = {
    ...draft,
    cameIn: tidy(draft.cameIn),
    wentOut: tidy(wentOut),
    reframe: draft.reframe.trim(),
    learned: draft.learned.trim(),
    createdAt: data.reflections[draft.id]?.createdAt ?? now,
    updatedAt: now,
  };
  const changes: Change[] = [put("reflections", record)];
  for (const { sortId } of record.wentOut) {
    const sort = data.sorts[sortId ?? ""];
    if (sort?.letGoPlan && !sort.letGoPlan.done)
      changes.push(
        put("sorts", { ...sort, letGoPlan: { ...sort.letGoPlan, done: true }, updatedAt: now }),
      );
  }
  return [...changes, ...rewardReflection(applyChanges(data, changes), record.id, now)];
}

/** Removes one look-back, from any day. Seeds already given stay: the ledger is never touched. */
export function deleteReflection(data: Data, date: DateKey): Change[] {
  return data.reflections[date] ? [remove("reflections", date)] : [];
}

/* ----------------------------------------------------------- after and before */

/** Which closing words fit. Every kind is as warm as the others, and none is better. */
export type ReflectClosing = "hard" | "cameIn" | "practice" | "quiet" | "usual";

const HEAVY = ["sad", "overwhelmed", "anxious", "lonely"];
const heavyFeelings = (r: ReflectionDraft) => r.feelings.filter((f) => HEAVY.includes(f)).length;

export function closingFor(r: ReflectionDraft): ReflectClosing {
  if ((r.dayRating !== null && r.dayRating <= 2) || (r.dayRating === null && heavyFeelings(r) > 1))
    return "hard";
  if (r.cameIn.length) return "cameIn";
  if (r.wentOut.length || r.sortIds.length || r.pauseIds.length || r.urgesRidden) return "practice";
  return r.feelings.length || r.reframe || r.learned ? "usual" : "quiet";
}

/** One thing to go on to, and it can always be left for another day. */
export type FollowOn = { kind: "help" | "reframes" | "glade"; route: string };

export function followOn(r: ReflectionDraft): FollowOn {
  if (r.dayRating === 1 || (heavyFeelings(r) > 1 && (r.dayRating ?? 1) <= 3))
    return { kind: "help", route: "/help?need=talk" };
  // With one reason marked, the page of thoughts has nothing left to ask.
  const [belief, another] = r.beliefs;
  if (belief && !another) return { kind: "reframes", route: `/reframes?belief=${belief}` };
  if (r.cameIn.length || belief) return { kind: "reframes", route: "/reframes" };
  return { kind: "glade", route: "/glade" };
}

/** Every look-back, newest month first and newest day first. `month` is "YYYY-MM". */
export function reflectionsByMonth(data: Data): { month: string; days: Reflection[] }[] {
  const months: { month: string; days: Reflection[] }[] = [];
  for (const id of Object.keys(data.reflections).sort().reverse()) {
    const month = id.slice(0, 7);
    if (months.at(-1)?.month !== month) months.push({ month, days: [] });
    months.at(-1)!.days.push(data.reflections[id]!);
  }
  return months;
}
