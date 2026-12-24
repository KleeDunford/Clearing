/**
 * The evening look-back: the one daily habit. It starts from what the app already knows about the
 * day, a quiet day takes one tap, and every day earns the same whatever was in it (I1, P12).
 */
import { applyChanges, list, put } from "../data";
import { rewardReflection } from "../glade";
import { decidedOn } from "../pause/decided";
import { leftHomeOn } from "../sort/leaving";
import { addDays, journalDateFor } from "../time";
import type {
  Belief,
  CameIn,
  Change,
  Data,
  DateKey,
  Id,
  MaybeBox,
  Ms,
  PauseRecord,
  Reflection,
  SortSession,
  WentOut,
} from "../types";
import { joinDay } from "./join";
import type { ReflectionDraft } from "./join";

/** In the order they come. A quiet day, and the shorter look-back, end at "day". */
export const REFLECT_STEPS = ["cameIn", "wentOut", "day", "felt", "thought"] as const;
export type ReflectStep = (typeof REFLECT_STEPS)[number];

/** Today and yesterday can be written or changed. Older days can be read. */
export function canReflectOn(date: DateKey, now: Ms): boolean {
  const today = journalDateFor(now);
  return date === today || date === addDays(today, -1);
}

/* ------------------------------------------------------------------- draft */

export const blankDay = (date: DateKey): ReflectionDraft => ({
  id: date,
  cameIn: [],
  wentOut: [],
  pauseIds: [],
  sortIds: [],
  boxIds: [],
  urgesRidden: 0,
  feelings: [],
  beliefs: [],
  reframe: "",
  learned: "",
  dayRating: null,
});

/**
 * The saved look-back for a date, or a new one, plus anything from that day it does not have yet.
 * What the person took off the list stays off: `pauseIds`, `sortIds` and `boxIds` remember what was
 * already brought in. Only what they said is filled in, on the day they said it: how a thing came in
 * or went out stays open until somebody says so.
 */
export function draftReflection(data: Data, date: DateKey, now: Ms): ReflectionDraft {
  const saved = data.reflections[date];
  const draft: ReflectionDraft = saved ? { ...saved } : blankDay(date);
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
  const boxesSeen = draft.boxIds ?? [];
  const boxes = list(data, "maybeBoxes").filter(
    (b) =>
      boxLeftOn(b) === date &&
      !boxesSeen.includes(b.id) &&
      ![draft, ...others].some((r) => r.wentOut.some((w) => w.id === boxLine(b))),
  );
  // One thing that left to make room for another, once they said that it did.
  const madeRoom = list(data, "pauses").filter(
    (p) => p.letGoPlan?.leftOn === date && !boxesSeen.includes(p.id),
  );
  // What made something hard on the day it began is that day's, also when it ends on this one.
  const reasons: Belief[] = beliefsIntroduced(data)
    ? [...pauses, ...sorts].flatMap((x) => (x.journalDate === date ? x.beliefs : []))
    : [];

  return {
    ...draft,
    cameIn: [...draft.cameIn, ...came.map(cameInFrom)],
    wentOut: [
      ...draft.wentOut,
      ...went.map(wentOutFrom),
      ...boxes.map(boxWentOut),
      ...madeRoom.map(roomWentOut),
    ],
    pauseIds: [...draft.pauseIds, ...pauses.map((p) => p.id)],
    sortIds: [...draft.sortIds, ...sorts.map((s) => s.id)],
    boxIds: [...boxesSeen, ...[...boxes, ...madeRoom].map((x) => x.id)],
    urgesRidden: draft.urgesRidden + ridden.length,
    beliefs: [...new Set([...draft.beliefs, ...reasons])],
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
  return leftHomeOn(s.letGoPlan, s.journalDate, s.updatedAt);
}
/** The same for a Maybe box they let go. Without a plan it goes by the day they decided. */
function boxLeftOn(b: MaybeBox): DateKey | null {
  if (b.outcome !== "letGo" || b.revisitedAt === null) return null;
  const decided = journalDateFor(b.revisitedAt);
  return b.letGoPlan ? leftHomeOn(b.letGoPlan, decided, b.updatedAt) : decided;
}

const cameInFrom = (p: PauseRecord): CameIn => ({
  id: `pause:${p.id}`,
  what: p.item,
  // A quick Pause doesn't ask how, and then stores "bought".
  route: p.placeSkipped && p.route === "bought" ? null : p.route,
  pauseId: p.id,
});
const wentOutFrom = (s: SortSession): WentOut => ({
  id: `sort:${s.id}`,
  what: s.letGoWhat || s.area,
  way: s.letGoPlan?.way ?? null,
  sortId: s.id,
});

/**
 * Something that was to leave, and nobody has said it did: a let-go pile, or a Maybe box they have
 * decided to let go. The list says so next to it, until it has been saved with it once.
 */
export function isPlanned(data: Data, { id, sortId }: WentOut): boolean {
  const sort = data.sorts[sortId ?? ""];
  if (sort?.letGoPlan) return !sort.letGoPlan.done;
  if (sort ? sort.firstTry : !id.startsWith(BOX)) return false;
  const box = data.maybeBoxes[id.slice(BOX.length)];
  if (!sort && box?.letGoPlan) return !box.letGoPlan.done;
  return !list(data, "reflections").some((r) => r.wentOut.some((w) => w.id === id));
}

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

const BOX = "maybe:";
const boxLine = (b: MaybeBox) => BOX + b.id;
const boxWentOut = (b: MaybeBox): WentOut => ({
  id: boxLine(b),
  what: b.label,
  way: b.letGoPlan?.way ?? null,
  sortId: null,
});

const ROOM = "room:";
const roomWentOut = ({ id, letGoWhat = "" }: PauseRecord): WentOut => ({
  id: ROOM + id,
  what: letGoWhat,
  way: null,
  sortId: null,
});

/* ------------------------------------------------------------------- steps */

/**
 * The steps for this day. The tap on "nothing came in, nothing went out" saves the day as it is, so
 * it really is one tap. The one page left is then how the day was (`quiet`), and what they put on it
 * is saved with it. `short` is the person's own setting. Every step can save and stop.
 */
export function reflectSteps(
  draft: ReflectionDraft,
  { quiet = false, short = false }: { quiet?: boolean; short?: boolean } = {},
): readonly ReflectStep[] {
  if (quiet && isQuiet(draft)) return ["cameIn", "day"];
  return short ? ["cameIn", "wentOut", "day"] : REFLECT_STEPS;
}

/** Nothing came in and nothing went out, as far as the page still says: see `thingsTakenOut`. */
export const saysQuiet = (day: Reflection) => isQuiet(day) && !day.thingsTakenOut;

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

/* ------------------------------------------------------------------ saving */

export interface SaveOptions {
  /** The day as it was when they opened it. Without it, the day is taken as they have it now. */
  base?: ReflectionDraft;
  /** The steps they have been shown. All of them, unless it says otherwise. */
  seen?: readonly ReflectStep[];
  /** For a day saved after it closed: the moment its reward comes. `now` is when they wrote it. */
  paidAt?: Ms;
}

/**
 * Saves the look-back and its reward together. Whatever was saved for this day since they opened it
 * is joined to it, never replaced (see `joinDay`).
 *
 * What the app filled in on a page they never saw is left off, and offered again another time: a
 * let-go pile, a Maybe box, a reason. A pile that stays on the "went out" list is marked as gone, so
 * Today doesn't ask about it again. Returns nothing for a day that is read-only.
 */
export function saveReflection(
  data: Data,
  draft: ReflectionDraft,
  now: Ms,
  { base, seen = REFLECT_STEPS, paidAt = now }: SaveOptions = {},
): Change[] {
  if (!canReflectOn(draft.id, now)) return [];
  const saved = data.reflections[draft.id];
  const fresh = draftReflection(data, draft.id, now);
  const day = saved ? joinDay(base ?? fresh, draft, fresh) : draft;
  const unseen = seen.includes("wentOut")
    ? []
    : day.wentOut.filter((w) => FILLED.test(w.id) && !saved?.wentOut.some((x) => x.id === w.id));
  const offeredAgain = (id: string) =>
    unseen.some((w) => w.sortId === id || w.id === BOX + id || w.id === ROOM + id);
  const tidy = <T extends { what: string }>(items: T[]) =>
    items.map((item) => ({ ...item, what: item.what.trim() }));
  const reframe = day.reframe.trim();
  const { keepThought, ...rest } = day;
  const record: Reflection = {
    ...rest,
    cameIn: tidy(day.cameIn),
    wentOut: tidy(day.wentOut.filter((w) => !unseen.includes(w))),
    sortIds: day.sortIds.filter((id) => !offeredAgain(id)),
    boxIds: (day.boxIds ?? []).filter((id) => !offeredAgain(id)),
    beliefs: seen.includes("felt") ? day.beliefs : (saved?.beliefs ?? []),
    reframe,
    learned: day.learned.trim(),
    ...(keepThought && reframe ? { keepThought } : null),
    createdAt: saved?.createdAt ?? now,
    updatedAt: now,
  };
  const changes: Change[] = [put("reflections", record)];
  // What is on the list left that day, so nothing asks whether it has.
  const left = { done: true, leftOn: record.id };
  for (const { id, sortId } of record.wentOut) {
    const sort = data.sorts[sortId ?? ""];
    if (sort?.letGoPlan && !sort.letGoPlan.done)
      changes.push(
        put("sorts", { ...sort, letGoPlan: { ...sort.letGoPlan, ...left }, updatedAt: now }),
      );
    const box = id.startsWith(BOX) ? data.maybeBoxes[id.slice(BOX.length)] : undefined;
    if (box?.letGoPlan && !box.letGoPlan.done)
      changes.push(
        put("maybeBoxes", { ...box, letGoPlan: { ...box.letGoPlan, ...left }, updatedAt: now }),
      );
  }
  return [...changes, ...rewardReflection(applyChanges(data, changes), record.id, paidAt, now)];
}

/** A line the app filled in, by its id. */
const FILLED = /^(sort|maybe|room):/;

/** Something they wrote that shows on a day: the name of a thing, a note, a thought, a sort's words. */
export type OwnLine =
  { in: "learned" | "reframe" } | { in: "cameIn" | "wentOut" | "hardest" | "easier"; id: Id };

/** Takes out one line of their own words, from any day. The rest of the day stays. */
export function takeOutLine(data: Data, date: DateKey, line: OwnLine, now: Ms): Change[] {
  if (line.in === "hardest" || line.in === "easier") {
    const sort = data.sorts[line.id];
    // Barely later than its last change: the day its pile left is read from that (`leftOn`).
    return sort ? [put("sorts", { ...sort, [line.in]: "", updatedAt: sort.updatedAt + 1 })] : [];
  }
  const day = data.reflections[date];
  if (!day) return [];
  const without = <T extends { id: Id }>(things: T[]) =>
    "id" in line ? things.filter((t) => t.id !== line.id) : things;
  const patch: Partial<Reflection> =
    line.in === "learned"
      ? { learned: "" }
      : line.in === "reframe"
        ? { reframe: "", keepThought: false }
        : line.in === "cameIn"
          ? { cameIn: without(day.cameIn), thingsTakenOut: true }
          : { wentOut: without(day.wentOut), thingsTakenOut: true };
  return [put("reflections", { ...day, ...patch, updatedAt: now })];
}

/** Puts back the line that was taken out last: `before` is the record it was in. */
export function putLineBack(data: Data, before: Reflection | SortSession, now: Ms): Change[] {
  if ("cameIn" in before)
    return data.reflections[before.id] ? [put("reflections", { ...before, updatedAt: now })] : [];
  const sort = data.sorts[before.id];
  return sort ? [put("sorts", { ...before, updatedAt: sort.updatedAt + 1 })] : [];
}

/** The sorting they did on a day, for its page. The one small thing of a first try is on its list. */
export const sortsOn = (data: Data, date: DateKey): SortSession[] =>
  list(data, "sorts").filter((s) => s.journalDate === date && !s.firstTry);
