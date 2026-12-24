/**
 * The evening look-back: the one daily habit. It starts from what the app already knows about the
 * day, a quiet day takes one tap, and every day earns the same whatever was in it (I1, P12).
 */
import { applyChanges, list, put } from "../data";
import { rewardReflection } from "../glade";
import { decidedOn } from "../pause/decided";
import { leavingPlanOf, leftHomeOn, leftOnDay, partId, sortOfPart } from "../sort/leaving";
import type { Leaving, LeavingRef } from "../sort/leaving";
import { addDays, journalDateFor } from "../time";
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
import { closingFor } from "./after";
import { joinDay } from "./join";
import type { ReflectionDraft } from "./join";

/** In the order they come. A quiet day, and the shorter look-back, end at "day". */
export const REFLECT_STEPS = ["cameIn", "wentOut", "day", "felt", "thought"] as const;
export type ReflectStep = (typeof REFLECT_STEPS)[number];

/**
 * What came in and went out can be written for today and yesterday. Older days can be read, and
 * their own words there can always be changed: see `changeWords`.
 */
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
  return canReflectOn(date, now) ? withWhatCame(data, draft) : draft;
}

/** The day with everything they told the app about it, and that it doesn't have yet. */
function withWhatCame<Day extends ReflectionDraft>(data: Data, draft: Day): Day {
  const date = draft.id;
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
  // They may have put it on this day, or another, themselves: see `wentOutLine`.
  const listed = new Set([draft, ...others].flatMap((r) => r.wentOut.map((w) => w.id)));
  const went = sorts.filter((s) => left(s) && !listed.has(wentOutFrom(s).id));
  const boxesSeen = draft.boxIds ?? [];
  const boxes = list(data, "maybeBoxes").filter(
    (b) => boxLeftOn(b) === date && !boxesSeen.includes(b.id) && !listed.has(boxLine(b)),
  );
  // One thing that left to make room for another, once they said that it did.
  const madeRoom = list(data, "pauses").filter(
    (p) =>
      p.letGoPlan?.leftOn === date &&
      !boxesSeen.includes(roomSeen(p)) &&
      !listed.has(roomWentOut(p).id),
  );
  // A part of a pile that went another way than the rest, on the day they say it did.
  const parts = list(data, "sorts")
    .flatMap(partsOf)
    .filter((p) => p.leftOn === date && !boxesSeen.includes(p.id) && !listed.has(p.line.id));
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
      ...parts.map((p) => p.line),
    ],
    pauseIds: [...draft.pauseIds, ...pauses.map((p) => p.id)],
    sortIds: [...draft.sortIds, ...sorts.map((s) => s.id)],
    boxIds: [...boxesSeen, ...[...boxes, ...parts].map((x) => x.id), ...madeRoom.map(roomSeen)],
    urgesRidden: draft.urgesRidden + ridden.length,
    beliefs: [...new Set([...draft.beliefs, ...reasons])],
  };
}

/** The day without some of the lines the app put on it, and as if it had never put them there. */
function withoutFilledIn<Day extends ReflectionDraft>(day: Day, lines: readonly WentOut[]): Day {
  if (!lines.length) return day;
  const offeredAgain = (id: string) =>
    lines.some((w) => w.sortId === id || [BOX, ROOM, PART].some((kind) => w.id === kind + id));
  return {
    ...day,
    wentOut: day.wentOut.filter((w) => !lines.includes(w)),
    sortIds: day.sortIds.filter((id) => !offeredAgain(id)),
    boxIds: (day.boxIds ?? []).filter((id) => !offeredAgain(id)),
  };
}

/**
 * A saved day the way to read it: with what they told the app about that day after they had looked
 * back on it. What was to leave and nobody has said it did stays out.
 */
export function dayToRead(data: Data, date: DateKey): Reflection | null {
  const saved = data.reflections[date];
  if (!saved) return null;
  const full = withWhatCame(data, saved);
  const planned = full.wentOut.filter((w) => !saved.wentOut.includes(w) && isPlanned(data, w));
  // Why something was hard is theirs to say, on the page that asks.
  return { ...withoutFilledIn(full, planned), beliefs: saved.beliefs };
}

/** All of them, newest first. Only a day that something was added to is worked out again. */
export function daysToRead(data: Data): Reflection[] {
  const days = Object.keys(data.reflections)
    .sort()
    .reverse()
    .map((id) => data.reflections[id]!);
  const pauses = new Set(days.flatMap((d) => d.pauseIds));
  const boxes = new Set(days.flatMap((d) => d.boxIds ?? []));
  const piles = new Set(days.flatMap((d) => d.wentOut.map((w) => w.sortId)));
  const added = new Set([
    ...list(data, "pauses").flatMap((p) => [
      pauses.has(p.id) ? null : endedOn(p),
      boxes.has(roomSeen(p)) ? null : p.letGoPlan?.leftOn,
    ]),
    ...list(data, "sorts").flatMap((s) => [
      piles.has(s.id) ? null : leftOn(s),
      ...partsOf(s).map((p) => (boxes.has(p.id) ? null : p.leftOn)),
    ]),
    ...list(data, "maybeBoxes").map((b) => (boxes.has(b.id) ? null : boxLeftOn(b))),
  ]);
  return days.map((day) => (added.has(day.id) ? dayToRead(data, day.id)! : day));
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
  const part = id.startsWith(PART) && data.sorts[sortOfPart(id.slice(PART.length)) ?? ""];
  if (part) return part.area === what ? "sort" : null;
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
/** What made room for it, and the thing itself when that went back to the store: two lines. */
const BACK = ":back";
const roomLine = (id: string, way: WayOut | null | undefined) => (way ? id + BACK : id);
const roomSeen = ({ id, letGoPlan }: PauseRecord) => roomLine(id, letGoPlan?.way);
const roomWentOut = (p: PauseRecord): WentOut => ({
  id: ROOM + roomSeen(p),
  what: p.letGoWhat ?? "",
  way: p.letGoPlan?.way ?? null,
  sortId: null,
});

const PART = "part:";
const partsOf = ({ id, area, alsoLeaves = [] }: SortSession) =>
  alsoLeaves.map(({ what, plan }, n) => ({
    id: partId(id, n),
    leftOn: plan?.leftOn ?? null,
    line: { id: PART + partId(id, n), what: what || area, way: plan?.way ?? null, sortId: null },
  }));

/**
 * What is still to leave, as a line for "went out": for a day that asks whether any of it did. Put it
 * on the list, and saving the day says that it left then (`saveReflection`).
 */
export function wentOutLine({ from, id, what, name, plan }: Leaving): WentOut {
  const line = { what: what || name, way: plan.way, sortId: null };
  if (from === "maybeBox") return { ...line, id: BOX + id };
  if (from === "pause") return { ...line, id: ROOM + roomLine(id, plan.way) };
  return sortOfPart(id) ? { ...line, id: PART + id } : { ...line, id: `sort:${id}`, sortId: id };
}
/** The plan that a line on the list belongs to. */
function refOf({ id, sortId }: WentOut): LeavingRef | null {
  if (sortId) return { from: "sort", id: sortId };
  if (id.startsWith(PART)) return { from: "sort", id: id.slice(PART.length) };
  if (id.startsWith(ROOM))
    return { from: "pause", id: id.slice(ROOM.length).replace(/:back$/, "") };
  return id.startsWith(BOX) ? { from: "maybeBox", id: id.slice(BOX.length) } : null;
}

/* ------------------------------------------------------------------- steps */

/**
 * The steps for this day. The tap on "nothing came in, nothing went out" saves the day as it is, so
 * it really is one tap. The one page left is then how the day was (`quiet`), and what they put on it
 * is saved with it. `short` is the person's own setting. Every step can save and stop.
 *
 * After a hard day there is no question for a kinder thought: what they are asked has an end, and
 * the last page has one line to read.
 */
export function reflectSteps(
  draft: ReflectionDraft,
  { quiet = false, short = false }: { quiet?: boolean; short?: boolean } = {},
): readonly ReflectStep[] {
  if (quiet && isQuiet(draft)) return ["cameIn", "day"];
  if (short) return ["cameIn", "wentOut", "day"];
  return closingFor(draft) === "hard" ? ["cameIn", "wentOut", "day", "felt"] : REFLECT_STEPS;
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

/**
 * That day's latest sort with something to say about how it felt, to show beside how they were. Not
 * on a hard day: then the numbers read like a test they got wrong.
 */
export function sortFelt(data: Data, draft: ReflectionDraft): SortSession | null {
  if (closingFor(draft) === "hard") return null;
  const felt = draft.sortIds.flatMap((id) => {
    const s = data.sorts[id];
    return s && s.journalDate === draft.id && (s.peak ?? s.end) !== null ? [s] : [];
  });
  return felt.at(-1) ?? null;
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
 * What the app filled in on a page they never saw, and they haven't said themselves, is left off and
 * offered again another time: a pile that was to leave, a reason. A pile that stays on the "went
 * out" list is marked as gone, so Today doesn't ask about it again. Returns nothing for a day whose
 * page has closed.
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
  const joined = saved ? joinDay(base ?? fresh, draft, fresh) : draft;
  const unseen = (w: WentOut) =>
    FILLED.test(w.id) && isPlanned(data, w) && !saved?.wentOut.some((x) => x.id === w.id);
  const day = withoutFilledIn(
    joined,
    seen.includes("wentOut") ? [] : joined.wentOut.filter(unseen),
  );
  const tidy = <T extends { what: string }>(items: T[]) =>
    items.map((item) => ({ ...item, what: item.what.trim() }));
  const reframe = day.reframe.trim();
  const { keepThought, ...rest } = day;
  const record: Reflection = {
    ...rest,
    cameIn: tidy(day.cameIn),
    wentOut: tidy(day.wentOut),
    boxIds: day.boxIds ?? [],
    beliefs: seen.includes("felt") ? day.beliefs : (saved?.beliefs ?? []),
    reframe,
    learned: day.learned.trim(),
    ...(keepThought && reframe ? { keepThought } : null),
    createdAt: saved?.createdAt ?? now,
    updatedAt: now,
  };
  const changes: Change[] = [put("reflections", record)];
  // What is on the list left that day, so nothing asks whether it has.
  for (const line of record.wentOut) {
    const ref = refOf(line);
    // One after the other: two parts of a pile are in one record.
    const sofar = applyChanges(data, changes);
    if (ref && leavingPlanOf(sofar, ref)?.done === false)
      changes.push(...leftOnDay(sofar, ref, record.id, now));
  }
  return [...changes, ...rewardReflection(applyChanges(data, changes), record.id, paidAt, now)];
}

/** A line the app filled in, by its id. */
const FILLED = /^(sort|maybe|room|part):/;

/** The sorting they did on a day, for its page. The one small thing of a first try is on its list. */
export const sortsOn = (data: Data, date: DateKey): SortSession[] =>
  list(data, "sorts").filter((s) => s.journalDate === date && !s.firstTry);
