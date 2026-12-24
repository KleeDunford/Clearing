/**
 * The evening look-back: the one daily habit. It starts from what they told the app about the day, a
 * quiet day takes one tap, and every day earns the same whatever was in it (I1, P12).
 */
import { applyChanges, list, profileOf, put, settingsOf } from "../data";
import { rewardReflection } from "../glade";
import { decidedOn, keepDay } from "../pause/decided";
import { lastLetter, openLetter } from "../safety/letter";
import {
  leavingPlanOf,
  leftHomeOn,
  leftOnDay,
  leftSince,
  partId,
  sortOfPart,
  stillLeaving,
  unanswerLeaving,
  undoLeaving,
} from "../sort/leaving";
import type { Leaving, LeavingRef } from "../sort/leaving";
import { addDays, daysBetween, journalDateFor } from "../time";
import type {
  Arrived,
  Belief,
  CameIn,
  Change,
  Data,
  DateKey,
  Id,
  LeavingPlan,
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
import { isOnlineBuy } from "./ordered";

/** In the order they come. */
const LONG = ["cameIn", "wentOut", "day", "felt", "thought"] as const;
/** With the page that is the whole of a short look-back, and the one for somebody who helps. */
export const REFLECT_STEPS = ["brief", ...LONG, "family"] as const;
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
 * or went out stays open until somebody says so, and what was to leave is asked about
 * (`mayHaveLeft`). Somebody who is here for another person has no tools, so nothing is filled in.
 */
export function draftReflection(data: Data, date: DateKey, now: Ms): ReflectionDraft {
  const saved = data.reflections[date];
  const draft: ReflectionDraft = saved ? { ...saved } : blankDay(date);
  return canReflectOn(date, now) && !isForAnother(data) ? withWhatCame(data, draft) : draft;
}
export const isForAnother = (data: Data) => profileOf(data).audience === "supporter";

/**
 * The day without what they have answered otherwise since it was written: the last answer counts, and
 * it belongs to the day they said. What waits to leave again can come back on it once it has left.
 */
export function asAnswered<Day extends ReflectionDraft>(data: Data, day: Day): Day {
  const cameIn = day.cameIn.filter(({ pauseId }) => {
    const p = data.pauses[pauseId ?? ""];
    return !p || tookHome(p);
  });
  const off = day.cameIn.filter((c) => !cameIn.includes(c)).map((c) => c.pauseId);
  const wentOut = day.wentOut.filter((line) => hasLeftOn(data, line, day.id));
  const boxIds = day.boxIds?.filter((id) => !waitsToLeave(data, id));
  if (!off.length && wentOut.length === day.wentOut.length && boxIds?.length === day.boxIds?.length)
    return day;
  const pauseIds = day.pauseIds.filter((id) => !off.includes(id));
  return { ...day, cameIn, wentOut, pauseIds, ...(boxIds ? { boxIds } : null) };
}
const tookHome = (p: PauseRecord) => p.outcome === "took" || p.waitResult === "took";

/** The day with everything they told the app about it, and that it doesn't have yet. */
function withWhatCame<Day extends ReflectionDraft>(data: Data, written: Day): Day {
  const draft = asAnswered(data, written);
  const date = draft.id;
  // Something settled on one day and looked back on once is not brought in again on another.
  const others = list(data, "reflections").filter((r) => r.id !== date);
  const pausesSeen = new Set([...draft.pauseIds, ...others.flatMap((r) => r.pauseIds)]);
  const pauses = list(data, "pauses").filter((p) => endedOn(p) === date && !pausesSeen.has(p.id));
  const came = pauses.filter(tookHome);
  const ridden = pauses.filter((p) => p.outcome === "left" || p.waitResult === "left");
  const sorts = list(data, "sorts").filter(
    (s) => s.journalDate === date && !draft.sortIds.includes(s.id),
  );
  // They may have put it on this day, or another, themselves: see `mayHaveLeft`.
  const listed = new Set([
    ...[draft, ...others].flatMap((r) => listedOn(data, r)),
    ...(draft.boxIds ?? []),
  ]);
  const went = whatLeft(data).flatMap(({ on, line }) =>
    on === date && !listed.has(line.id) ? [line] : [],
  );
  // What made something hard on the day it began is that day's, also when it ends on this one.
  const reasons: Belief[] = beliefsIntroduced(data)
    ? [...pauses, ...sorts].flatMap((x) => (x.journalDate === date ? x.beliefs : []))
    : [];

  return {
    ...draft,
    cameIn: [...draft.cameIn, ...came.map(cameInFrom)],
    wentOut: [...draft.wentOut, ...went],
    pauseIds: [...draft.pauseIds, ...pauses.map((p) => p.id)],
    sortIds: [...draft.sortIds, ...sorts.map((s) => s.id)],
    boxIds: [...(draft.boxIds ?? []), ...went.map((w) => w.id)],
    urgesRidden: draft.urgesRidden + ridden.length,
    beliefs: [...new Set([...draft.beliefs, ...reasons])],
  };
}

/** A saved day the way to read it: with what they told the app about that day after they had looked back on it. */
export function dayToRead(data: Data, date: DateKey): Reflection | null {
  const saved = data.reflections[date];
  // Why something was hard is theirs to say, on the page that asks.
  return saved ? { ...withWhatCame(data, saved), beliefs: saved.beliefs } : null;
}

/** All of them, newest first. Only a day that something has changed on is worked out again. */
export function daysToRead(data: Data): Reflection[] {
  const days = Object.keys(data.reflections)
    .sort()
    .reverse()
    .map((id) => data.reflections[id]!);
  const pauses = new Set(days.flatMap((d) => d.pauseIds));
  const listed = new Set(days.flatMap((d) => [...d.wentOut.map((w) => w.id), ...(d.boxIds ?? [])]));
  const added = new Set([
    ...list(data, "pauses").map((p) => (pauses.has(p.id) ? null : endedOn(p))),
    ...whatLeft(data).map(({ on, line }) => (listed.has(line.id) ? null : on)),
    ...days.flatMap((day) => (asAnswered(data, day) === day ? [] : [day.id])),
  ]);
  return days.map((day) => (added.has(day.id) ? dayToRead(data, day.id)! : day));
}

/** The day a Pause was settled. Null while something is still waiting. */
function endedOn(p: PauseRecord): DateKey | null {
  if (p.outcome !== "waiting") return p.journalDate;
  return p.waitResult ? decidedOn(p) : null;
}

const cameInFrom = (p: PauseRecord): CameIn => ({
  id: PAUSE + p.id,
  what: p.item,
  // A quick Pause doesn't ask how, and then stores "bought".
  route: p.placeSkipped && p.route === "bought" ? null : p.route,
  pauseId: p.id,
});

/* ------------------------------------------------------------- what left, and what may have */

/** Something they said has left. */
export interface LeftHome {
  on: DateKey;
  /** The line for it on the "went out" list. */
  line: WentOut;
  /** Its plan, and where that is kept. A first try had none: they let it go there and then. */
  ref: LeavingRef | null;
  plan: LeavingPlan | null;
}
/** Everything they said has left, with the day it did. */
export function leftHome(data: Data): LeftHome[] {
  return whatLeft(data).map((left) => {
    const ref = refOf(left.line);
    const plan = ref && leavingPlanOf(data, ref);
    return { ...left, ref: plan && ref, plan };
  });
}
/** The same, without its plan. */
function whatLeft(data: Data): { on: DateKey; line: WentOut }[] {
  const lines: { on: DateKey | null; line: WentOut }[] = [
    ...list(data, "sorts").map((s) => ({
      // The one thing of a first try had no plan. They let it go there and then.
      on: s.letGoPlan
        ? leftHomeOn(s.letGoPlan, s.updatedAt)
        : s.firstTry && s.counts?.letGo
          ? s.journalDate
          : null,
      line: sortWentOut(s),
    })),
    ...list(data, "maybeBoxes").map((b) => ({
      on: b.outcome === "letGo" && b.letGoPlan ? leftHomeOn(b.letGoPlan, b.updatedAt) : null,
      line: boxWentOut(b),
    })),
    ...list(data, "pauses").map((p) => ({ on: p.letGoPlan?.leftOn ?? null, line: roomWentOut(p) })),
    ...list(data, "sorts").flatMap(partsOf),
  ];
  return lines.flatMap(({ on, line }) => (on ? [{ on, line }] : []));
}

/**
 * What was to leave and nobody has said it did, for a day that asks whether any of it went: the first
 * to go first. Only what they had decided by that day. Put a line on the list, and saving the day
 * says that it left then (`saveReflection`).
 */
export function mayHaveLeft(data: Data, day: ReflectionDraft): WentOut[] {
  const planned = stillLeaving(data)
    .filter((leaving) => (leftSince(data, leaving) ?? day.id) <= day.id)
    .map(wentOutLine);
  // Let go without a plan. It is asked about on the day they decided, and then no more.
  const unplanned = [
    ...list(data, "sorts")
      .filter((s) => !s.letGoPlan && !s.firstTry && s.counts?.letGo && s.journalDate === day.id)
      .map(sortWentOut),
    ...list(data, "maybeBoxes")
      .filter((b) => b.outcome === "letGo" && !b.letGoPlan && lookedInto(b) === day.id)
      .map(boxWentOut),
  ];
  const listed = new Set([
    ...day.wentOut.map((w) => w.id),
    ...list(data, "reflections").flatMap((r) => (r.id === day.id ? [] : listedOn(data, r))),
  ]);
  return [...planned, ...unplanned].filter((line) => !listed.has(line.id));
}

/** The line of a Maybe box on the "went out" list. */
export const boxLine = (id: Id) => BOX + id;
/** The day they last looked into a Maybe box. */
export const lookedInto = ({ revisitedAt }: MaybeBox): DateKey | null =>
  revisitedAt === null ? null : journalDateFor(revisitedAt);

const PAUSE = "pause:";
const SORT = "sort:";
const BOX = "maybe:";
const ROOM = "room:";
const PART = "part:";
/** What made room for something, and the thing itself when that went back to the store: two lines. */
const BACK = ":back";

const sortWentOut = (s: SortSession): WentOut => ({
  id: SORT + s.id,
  what: s.letGoWhat || s.area,
  way: s.letGoPlan?.way ?? null,
  sortId: s.id,
});
const boxWentOut = (b: MaybeBox): WentOut => ({
  id: boxLine(b.id),
  what: b.label,
  way: b.letGoPlan?.way ?? null,
  sortId: null,
});
const roomLine = (id: string, way: WayOut | null | undefined) => ROOM + id + (way ? BACK : "");
const roomWentOut = ({ id, letGoWhat = "", letGoPlan }: PauseRecord): WentOut => ({
  id: roomLine(id, letGoPlan?.way),
  what: letGoWhat,
  way: letGoPlan?.way ?? null,
  sortId: null,
});
const partsOf = ({ id, area, alsoLeaves = [] }: SortSession) =>
  alsoLeaves.map(({ what, plan }, n) => ({
    on: plan?.leftOn ?? null,
    line: { id: PART + partId(id, n), what: what || area, way: plan?.way ?? null, sortId: null },
  }));

function wentOutLine({ from, id, what, name, plan }: Leaving): WentOut {
  const line = { what: what || name, way: plan.way, sortId: null };
  if (from === "maybeBox") return { ...line, id: boxLine(id) };
  if (from === "pause") return { ...line, id: roomLine(id, plan.way) };
  return sortOfPart(id) ? { ...line, id: PART + id } : { ...line, id: SORT + id, sortId: id };
}
/** The plan that a line on the list belongs to. */
function refOf({ id, sortId }: Pick<WentOut, "id"> & Partial<WentOut>): LeavingRef | null {
  if (sortId) return { from: "sort", id: sortId };
  if (id.startsWith(SORT)) return { from: "sort", id: id.slice(SORT.length) };
  if (id.startsWith(PART)) return { from: "sort", id: id.slice(PART.length) };
  if (id.startsWith(ROOM))
    return { from: "pause", id: id.slice(ROOM.length).replace(/:back$/, "") };
  return id.startsWith(BOX) ? { from: "maybeBox", id: id.slice(BOX.length) } : null;
}
/** Whether what a line is about is at home, and waits for its day. By the id of the line. */
export function waitsToLeave(data: Data, id: string): boolean {
  const ref = refOf({ id });
  return !!ref && leavingPlanOf(data, ref)?.done === false;
}

/** Whether a line that isn't there, or is taken out, leaves something to answer. By its id. */
export function waitsAgain(data: Data, id: string): boolean {
  const pause = data.pauses[id.startsWith(PAUSE) ? id.slice(PAUSE.length) : ""];
  return pause ? isUndecided(pause) : waitsToLeave(data, id);
}

/** Whether a line says what they last answered: it left, and on this day. Their own words always do. */
function hasLeftOn(data: Data, line: WentOut, day: DateKey): boolean {
  const ref = refOf(line);
  const plan = ref && leavingPlanOf(data, ref);
  if (!ref) return true;
  if (plan) return plan.done && (plan.leftOn ?? day) === day;
  // Without a plan they have kept it after all, unless it went without one.
  if (ref.from === "pause") return !data.pauses[ref.id];
  if (ref.from === "maybeBox") return (data.maybeBoxes[ref.id]?.outcome ?? "letGo") === "letGo";
  const sort = data.sorts[sortOfPart(ref.id) ?? ref.id];
  return !sort || (!sortOfPart(ref.id) && !!sort.counts?.letGo);
}
const listedOn = (data: Data, day: ReflectionDraft): string[] =>
  day.wentOut.filter((line) => hasLeftOn(data, line, day.id)).map((line) => line.id);

/** The two lists of a day: what came in, and what went out. */
type Lists = Pick<ReflectionDraft, "cameIn" | "wentOut">;

/**
 * What the lists say is an answer like any other, the moment it is on them: a line they put on left
 * that day, and one they take off waits to leave again. A thing they had waited with and got goes the
 * same way: without its line they are asked about it again. Whoever asks next asks about what is true.
 */
export function answerWithLines(
  data: Data,
  date: DateKey,
  { was, is }: { was: Lists; is: Lists },
  now: Ms,
): Change[] {
  const changes: Change[] = [];
  // One after the other: two parts of a pile are in one record.
  const sofar = () => applyChanges(data, changes);
  const answer = (line: WentOut, change: (sofar: Data, ref: LeavingRef) => Change[]) => {
    const ref = refOf(line);
    if (ref) changes.push(...change(sofar(), ref));
  };
  for (const line of without(was.wentOut, is.wentOut))
    if (hasLeftOn(data, line, date))
      answer(line, (sofar, ref) => unanswerLeaving(sofar, ref, null, now));
  for (const line of without(is.wentOut, was.wentOut))
    answer(line, (sofar, ref) =>
      leavingPlanOf(sofar, ref)?.done === false ? leftOnDay(sofar, ref, date, now) : [],
    );
  const decide = (line: CameIn, when: (p: PauseRecord) => boolean, result: "took" | null) => {
    const p = sofar().pauses[line.pauseId ?? ""];
    if (!p || !when(p)) return;
    const { decidedOn: _, ...rest } = p;
    const on = result && { decidedOn: date };
    changes.push(put("pauses", { ...rest, waitResult: result, ...on, updatedAt: now }));
  };
  for (const line of without(was.cameIn, is.cameIn))
    decide(line, (p) => endedOn(p) === date && canAskAgain(data, p), null);
  for (const line of without(is.cameIn, was.cameIn)) decide(line, isUndecided, "took");
  return changes;
}
const without = <T extends { id: Id }>(lines: readonly T[], others: readonly T[]): T[] =>
  lines.filter((line) => !others.some(({ id }) => id === line.id));

const isUndecided = (p: PauseRecord) => p.outcome === "waiting" && p.waitResult === null;
/** They waited, and then said they got it. Nothing they said since shows that it is there. */
const canAskAgain = (data: Data, p: PauseRecord) =>
  p.outcome === "waiting" &&
  p.waitResult === "took" &&
  !p.endedUp &&
  !p.letGoPlan &&
  !list(data, "reflections").some((r) => r.arrived?.some(({ id }) => id === p.id));

/** The things whose line they took off, and that they are asked about again. */
export function askedAgain(data: Data, was: Lists, is: Lists): Id[] {
  return without(was.cameIn, is.cameIn).flatMap(({ pauseId }) => {
    const p = data.pauses[pauseId ?? ""];
    return p && isUndecided(p) ? [p.id] : [];
  });
}
/** The day as if it had never had these things. Then a new answer brings their line back. */
export const withoutThings = <Day extends ReflectionDraft>(day: Day, ids: readonly Id[]): Day =>
  ids.length
    ? {
        ...day,
        cameIn: day.cameIn.filter(({ pauseId }) => !pauseId || !ids.includes(pauseId)),
        pauseIds: day.pauseIds.filter((id) => !ids.includes(id)),
      }
    : day;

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
  const box = id.startsWith(BOX) && data.maybeBoxes[id.slice(BOX.length)];
  return box && box.label === what ? "maybeBox" : null;
}

/* --------------------------------------------------------------------- what arrived */

/** A guess (P11): what was ordered longer ago than this has come, or never will. */
const ORDERED_WITHIN_DAYS = 30;
const ARRIVALS = 3;

/**
 * What they bought in an online store and may have found at the door that day. The latest first, and
 * three at most.
 */
export function mayHaveArrived(data: Data, day: ReflectionDraft): Arrived[] {
  const days = list(data, "reflections");
  const there = new Set([day, ...days].flatMap((r) => (r.arrived ?? []).map((a) => a.id)));
  // They took its line off the day they got it. As far as they say, nothing is to come.
  const isOff = (p: PauseRecord) =>
    days.some(
      (r) =>
        r.id === endedOn(p) &&
        r.pauseIds.includes(p.id) &&
        !r.cameIn.some(({ pauseId }) => pauseId === p.id),
    );
  return list(data, "pauses")
    .filter((p) => {
      if (p.outcome !== "took" && p.waitResult !== "took") return false;
      if (!isOnlineBuy(p) || there.has(p.id) || isOff(p)) return false;
      // They have said where it is by now.
      if (p.endedUp && p.endedUp !== "skipped") return false;
      const days = daysBetween(endedOn(p)!, day.id);
      return days > 0 && days <= ORDERED_WITHIN_DAYS;
    })
    .sort((a, b) => (endedOn(a)! < endedOn(b)! ? 1 : -1))
    .slice(0, ARRIVALS)
    .map(({ id, item }) => ({ id, what: item }));
}

/* ------------------------------------------------------------------- steps */

/** What each kind of look-back is made of. */
export interface StepsFor {
  /** The one tap on "Nothing today" has saved the day as it is. How it was is the one page left. */
  quiet?: boolean;
  /** One page about what they did, which can be all of it. How it was is behind it (`isShort`). */
  short?: boolean;
  /** One page for somebody who is here for another person (`isForAnother`). */
  forAnother?: boolean;
}

/**
 * The steps for this day. Every one of them can save and stop. After a hard day there is no question
 * for a kinder thought: what they are asked has an end, and the last page has one line to read.
 */
export function reflectSteps(
  draft: ReflectionDraft,
  { quiet = false, short = false, forAnother = false }: StepsFor = {},
): readonly ReflectStep[] {
  if (forAnother) return ["family"];
  if (quiet && isQuiet(draft)) return ["cameIn", "day"];
  if (short) return ["brief", "day", "felt"];
  return closingFor(draft) === "hard" ? LONG.filter((step) => step !== "thought") : LONG;
}

/** What each page has of the day. */
const ON_PAGE: Record<ReflectStep, readonly (keyof ReflectionDraft)[]> = {
  brief: ["cameIn", "wentOut", "learned"],
  cameIn: ["cameIn", "arrived", "urgesRidden"],
  wentOut: ["wentOut"],
  day: ["dayRating", "learned"],
  felt: ["feelings", "beliefs"],
  thought: ["reframe", "keepThought"],
  family: ["dayRating", "feelings", "learned"],
};
/** Whether two versions of a day read differently on any of these pages. */
export function differOn(
  pages: readonly ReflectStep[],
  one: ReflectionDraft,
  other: ReflectionDraft,
): boolean {
  const said = (part: unknown) =>
    JSON.stringify(Array.isArray(part) && !part.length ? null : part || null);
  return pages
    .flatMap((page) => ON_PAGE[page])
    .some((part) => said(one[part]) !== said(other[part]));
}

/**
 * Whether the look-back is the one page: when they chose that, and until they choose, for somebody
 * with a letter about their home (E17).
 */
export const isShort = (data: Data): boolean =>
  settingsOf(data).shortLookBack ?? !!openLetter(data);

/**
 * A letter about their home changes the look-back by itself. It says so once: on the first short one,
 * and on the first one after the letter is settled. Null on every other evening, and as soon as they
 * have chosen for themselves.
 */
export function letterChanged(data: Data): "short" | "usual" | null {
  const letter = lastLetter(data);
  if (!letter || settingsOf(data).shortLookBack !== undefined || isForAnother(data)) return null;
  const { savedAt, settledAt } = letter;
  const written = list(data, "reflections").map((day) => day.createdAt);
  if (!settledAt) return written.some((at) => at >= savedAt) ? null : "short";
  // Without a short one there is nothing that went back to what it was.
  const was = written.some((at) => at >= savedAt && at < settledAt);
  return was && !written.some((at) => at >= settledAt) ? "usual" : null;
}

/** Nothing came in and nothing went out, as far as the page still says: see `thingsTakenOut`. */
export const saysQuiet = (day: Reflection) => isQuiet(day) && !day.thingsTakenOut;

/** Nothing came in and nothing went out. The one-tap answer is offered when this is true. */
export function isQuiet(draft: ReflectionDraft): boolean {
  return !draft.cameIn.length && !draft.wentOut.length && !draft.arrived?.length;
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
 * is joined to it, never replaced (see `joinDay`). A day can be saved with every letter they type.
 *
 * Reasons the app ticked on a page they never saw are left off and offered again another time. What is
 * on the "went out" list is marked as gone, so nothing asks about it again, and what they took off a
 * list waits again (`answerWithLines`). Returns nothing for a day whose page has closed.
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
  const tidy = <T extends { what: string }>(items: T[]) =>
    items.map((item) => ({ ...item, what: item.what.trim() }));
  const reframe = day.reframe.trim();
  const { keepThought, question, arrived, ...rest } = day;
  const cameIn = tidy(day.cameIn);
  const wentOut = tidy(day.wentOut);
  const both = <K extends keyof Lists>(list: K) => [
    ...(saved?.[list] ?? []),
    ...(base?.[list] ?? []),
  ];
  const was = { cameIn: both("cameIn"), wentOut: both("wentOut") } as Lists;
  const answers = answerWithLines(data, day.id, { was, is: { cameIn, wentOut } }, now);
  const after = applyChanges(data, answers);
  const boxIds = new Set([...(day.boxIds ?? []), ...wentOut.filter(refOf).map((w) => w.id)]);
  const record: Reflection = {
    ...rest,
    pauseIds: withoutThings(day, askedAgain(after, was, day)).pauseIds,
    cameIn,
    wentOut,
    boxIds: [...boxIds].filter((id) => !waitsToLeave(after, id)),
    ...(arrived?.length ? { arrived } : null),
    beliefs: seen.includes("felt") ? day.beliefs : (saved?.beliefs ?? []),
    reframe,
    learned: day.learned.trim(),
    ...(question && reframe ? { question } : null),
    ...(keepThought && reframe ? { keepThought } : null),
    createdAt: saved?.createdAt ?? now,
    updatedAt: now,
  };
  const changes: Change[] = [put("reflections", record), ...answers];
  // The woods, and what comes there, are for the person who practices.
  if (isForAnother(data)) return changes;
  return [...changes, ...rewardReflection(applyChanges(data, changes), record.id, paidAt, now)];
}

/** Whether a day says something else than it did in `before`. */
export function hasChanged(before: Data, data: Data, date: DateKey): boolean {
  const said = ({ updatedAt: _, ...day }: Partial<Reflection> = {}) => JSON.stringify(day);
  return said(before.reflections[date]) !== said(data.reflections[date]);
}

/**
 * Puts a day back the way it was in `before`, when they opened it to change it. What that change
 * said had left, or hadn't, is as it was too.
 */
export function undoChanges(data: Data, date: DateKey, before: Data, now: Ms): Change[] {
  const was = before.reflections[date];
  const is = data.reflections[date];
  if (!was || !is) return [];
  const changes: Change[] = [put("reflections", { ...was, updatedAt: now })];
  for (const line of [...is.wentOut, ...was.wentOut]) {
    const ref = refOf(line);
    const sofar = applyChanges(data, changes);
    const plan = ref && leavingPlanOf(before, ref);
    if (ref && plan && plan.done !== leavingPlanOf(sofar, ref)?.done)
      changes.push(...undoLeaving(sofar, ref, plan, now));
  }
  for (const { pauseId = "" } of was.cameIn) {
    const [then, since] = [before.pauses[pauseId ?? ""], data.pauses[pauseId ?? ""]];
    if (then?.waitResult && since && isUndecided(since))
      changes.push(put("pauses", { ...then, ...keepDay(then), updatedAt: now }));
  }
  return changes;
}

/** The sorting they did on a day, for its page. One thing they decided about by itself is a note. */
export const sortsOn = (data: Data, date: DateKey): SortSession[] =>
  list(data, "sorts").filter((s) => s.journalDate === date && !s.firstTry);

/**
 * Whether the day has a line for a sort. "Out: Some things from …" says it already, for a pile that
 * left the same day, and they can have taken the line out.
 */
export const saysSort = (
  { wentOut, linesOut = [] }: Pick<Reflection, "wentOut" | "linesOut">,
  { id }: SortSession,
): boolean => !linesOut.includes(sortKey(id)) && !wentOut.some((w) => w.sortId === id);
export const sortKey = (id: Id) => SORT + id;

/** They stopped before anything was put anywhere, so it isn't said that they sorted. */
export const onlyStarted = ({ piles, counts, actualSeconds, leaveAlone }: SortSession): boolean =>
  !piles?.length && !counts && (leaveAlone === "tooMuch" || actualSeconds < 60);
