/**
 * The Sort session (S4): a short, bounded practice at letting go. The person guesses how hard it
 * will be, sorts, and says how it was. The gap between the two is theirs to see (F11).
 *
 * The shortest way through is where, guess, sort, done. "It's too much right now" goes from the
 * sorting straight to the end, and how it was is offered from there. Stopping early, letting
 * nothing go and letting a lot go are all saved the same way and earn the same (I4).
 */
import { applyChanges, draftOf, dropDraft, list, makeId, put, remove } from "../data";
import { rewardPractice } from "../glade";
import { canAskOn, createMaybeBox, maybeRevisitDate } from "../maybe";
import { goBack, goNext, goTo, stepOf } from "../pause/trail";
import type { Trail } from "../pause/trail";
import { rankReframes } from "../reframes";
import type { ReframeCard } from "../reframes";
import { roomInFocus } from "../rooms";
import { addDays, isDateKey, journalDateFor, MINUTE_MS } from "../time";
import type {
  Belief,
  Change,
  Data,
  DateKey,
  Id,
  MaybeBox,
  Ms,
  Rating10,
  SortCategory,
  SortPile,
  SortSession,
  WayOut,
} from "../types";
import { FIRST_TRY_MINUTES, suggestSession } from "./suggest";
import { NEW_TIMER, sortedFor, startTimer, stopTimer } from "./timer";
import type { SortTimer } from "./timer";

export * from "./leaving";
export * from "./places";
export * from "./suggest";
export * from "./timer";

export type SortStep =
  | "area"
  | "guess"
  | "sorting"
  /** How it was: the hardest moment, and how it is now. */
  | "after"
  | "piles"
  /** Where the let-go pile goes, and when. Shown when there is one. */
  | "plan"
  /** The Maybe box's name and date. Shown when there is one. */
  | "maybe"
  | "done"
  /** What was hardest, what was easier. Opened from the end by whoever wants to write. */
  | "notes";

export interface SortDraft {
  id: Id;
  startedAt: Ms;
  trail: Trail<SortStep>;
  area: string;
  roomId: Id | null;
  category: SortCategory;
  minutes: number;
  predicted: Rating10 | null;
  timer: SortTimer;
  /** Sorted here before they put it down and came back. Saved with the rest; the clock starts new. */
  earlier?: Ms;
  peak: Rating10 | null;
  end: Rating10 | null;
  piles: SortPile[];
  beliefs: Belief[];
  hardest: string;
  easier: string;
  reframeHelped: Id | null;
  /** What the plan step holds. Null until they get there. `way` is null until it is clear or said. */
  plan: { way: WayOut | null; when: DateKey } | null;
  /** What was in the let-go pile, if they say. */
  what?: string;
  /** They pressed "Save the plan". Having seen the page is not an answer. */
  planned?: boolean;
  /** What the Maybe step holds. Null until they get there. */
  maybe: Pick<MaybeBox, "label" | "where" | "revisitOn"> | null;
  /** They pressed "Save the box". "No box this time" takes it back. */
  boxed?: boolean;
  /** There is more to do in this spot. Theirs to change at the end. */
  unfinished?: boolean;
  /** They stopped because it was too much. The last page is quieter, and the spot is left alone. */
  tooMuch?: boolean;
  /** Put down, and they put the offer to go on away as well: see `leavePlaceAlone`. */
  leaveAlone?: "putAway";
}

export type SortPrefill = Partial<Pick<SortDraft, "area" | "roomId" | "category" | "minutes">> & {
  /** A sort to go on from: the same spot, room and kind. */
  again?: Id;
};

/** Starts on the suggested length, and the first one in their first room. All of it can change. */
export function newSortDraft(
  data: Data,
  now: Ms,
  entropy: string,
  { again, ...prefill }: SortPrefill = {},
): SortDraft {
  const sorted = list(data, "sorts").some((s) => !s.firstTry);
  const draft: SortDraft = {
    id: makeId(now, entropy),
    startedAt: now,
    trail: ["area"],
    area: prefill.area ?? "",
    roomId: prefill.roomId ?? (sorted ? null : (roomInFocus(data)?.id ?? null)),
    category: prefill.category ?? "mixed",
    minutes: prefill.minutes ?? suggestSession(data, now).minutes,
    predicted: null,
    timer: NEW_TIMER,
    peak: null,
    end: null,
    piles: [],
    beliefs: [],
    hardest: "",
    easier: "",
    reframeHelped: null,
    plan: null,
    maybe: null,
  };
  const before = again ? data.sorts[again] : undefined;
  return before ? sortAgain(data, draft, before) : draft;
}

/**
 * Goes on in a spot they have sorted before. Everything about it is known, so the guess is next. It
 * is two minutes, like every other way of coming back to a sort. One step back they can change it.
 */
export function sortAgain(
  data: Data,
  draft: SortDraft,
  { area, roomId, category }: Pick<SortSession, "area" | "roomId" | "category">,
): SortDraft {
  return {
    ...draft,
    area,
    roomId: roomId && data.rooms[roomId] ? roomId : null,
    category,
    minutes: FIRST_TRY_MINUTES,
    trail: ["area", "guess"],
  };
}

/* ------------------------------------------------------------------- the flow */

export function sortSteps(draft: SortDraft): SortStep[] {
  return [
    "area",
    "guess",
    "sorting",
    "after",
    "piles",
    ...(draft.piles.includes("letGo") ? (["plan"] as const) : []),
    ...(draft.piles.includes("maybe") ? (["maybe"] as const) : []),
    ...(draft.trail.includes("notes") ? (["notes"] as const) : []),
    "done",
  ];
}

export const sortStep = (draft: SortDraft): SortStep => stepOf(draft.trail);
/**
 * Out of every step there could be, so naming a pile never moves it backward. Once they have been
 * at the end it stays full: whatever they open from there is extra.
 */
export function sortProgress({ trail }: Pick<SortDraft, "trail">): { at: number; of: number } {
  const all: SortStep[] = ["area", "guess", "sorting", "after", "piles", "plan", "maybe", "done"];
  const ended = trail.includes("done") || stepOf(trail) === "notes";
  return { at: ended ? all.length : all.indexOf(stepOf(trail)) + 1, of: all.length };
}

/** Every step can be skipped. Saving a plan takes a way out and a real date, saving a box a real date. */
export function canContinueSort(
  draft: SortDraft,
  today: DateKey,
  step: SortStep = sortStep(draft),
): boolean {
  if (step === "plan") return !draft.plan || (!!draft.plan.way && isDateKey(draft.plan.when));
  if (step === "maybe") return !draft.maybe || canAskOn(draft.maybe.revisitOn, today);
  return true;
}

/**
 * Arriving somewhere: the timer runs while they sort, and the last steps come filled in with what
 * is known. That alone saves nothing: see `planned` and `boxed`.
 */
function arrive(draft: SortDraft, to: Trail<SortStep>, now: Ms): SortDraft {
  const step = stepOf(to);
  // There is one end, however often they open something from it. Back leads through what they did.
  const trail =
    step === "done" ? goTo(["area", ...to.slice(1).filter((s) => s !== "done")], "done") : to;
  const today = journalDateFor(now);
  let { plan, maybe } = draft;
  if (step === "plan") {
    plan ??= defaultPlan(draft.category, today);
    // Picked on an earlier day and never saved: a pile can't leave yesterday.
    if (plan.when < today) plan = { ...plan, when: today };
  }
  if (step === "maybe") {
    maybe ??= { label: draft.area.trim(), where: "", revisitOn: maybeRevisitDate(today) };
    if (!canAskOn(maybe.revisitOn, today)) maybe = { ...maybe, revisitOn: maybeRevisitDate(today) };
  }
  const timer = step === "sorting" ? startTimer(draft.timer, now) : stopTimer(draft.timer, now);
  return { ...draft, trail, timer, plan, maybe };
}

const onward = (draft: SortDraft, now: Ms): SortDraft =>
  arrive(draft, goNext(sortSteps(draft), draft.trail), now);

/** The main button. On the last steps it is "Save", and only that makes a plan or a box. */
export function sortNext(draft: SortDraft, now: Ms): SortDraft {
  const step = sortStep(draft);
  return onward(
    {
      ...draft,
      planned: step === "plan" ? !!draft.plan?.way : draft.planned,
      boxed: step === "maybe" ? true : draft.boxed,
    },
    now,
  );
}
/** Changes nothing they have said. Going back through a page is not an answer to it. */
export const sortBack = (draft: SortDraft, now: Ms): SortDraft =>
  arrive(draft, goBack(sortSteps(draft), draft.trail), now);

/**
 * Going on with one that was put down, maybe days ago. If they were sorting it is a fresh start: the
 * clock begins at nothing, and the time from before is kept for the record.
 */
export function sortResume({ leaveAlone: _was, ...draft }: SortDraft, now: Ms): SortDraft {
  const fresh = sortStep(draft) === "sorting";
  const earlier = sortedInAll(draft, now);
  return arrive(fresh ? { ...draft, earlier, timer: NEW_TIMER } : draft, draft.trail, now);
}
/** All the time in this sort, with what came before they put it down. */
export const sortedInAll = ({ earlier = 0, timer }: SortDraft, now: Ms): Ms =>
  earlier + sortedFor(timer, now);
/**
 * The minutes until the app says that the time is up: what they picked. Coming back to one that they
 * put down it is two, because beginning again is the hard part. They can always keep going.
 */
export const sortMinutes = ({ earlier = 0, minutes }: Pick<SortDraft, "earlier" | "minutes">) =>
  earlier >= MINUTE_MS ? Math.min(minutes, FIRST_TRY_MINUTES) : minutes;

/**
 * Leaves the step they are on without an answer to it. The words in a plan or a box stay on its
 * page, for someone who goes back and wants it after all.
 */
export function sortSkip(draft: SortDraft, now: Ms): SortDraft {
  const step = sortStep(draft);
  return onward(
    {
      ...draft,
      predicted: step === "guess" ? null : draft.predicted,
      piles: step === "piles" ? [] : draft.piles,
      planned: step === "plan" ? false : draft.planned,
      boxed: step === "maybe" ? false : draft.boxed,
    },
    now,
  );
}
/** "Finish here": from how it was, or any step after it, straight to the end. */
export const sortToEnd = (draft: SortDraft, now: Ms): SortDraft =>
  arrive(draft, goTo(draft.trail, "done"), now);
/** "It's too much right now", and stop: to the end, nothing asked, and the spot kept and left alone. */
export const sortStop = (draft: SortDraft, now: Ms): SortDraft =>
  sortToEnd({ ...draft, unfinished: true, tooMuch: true }, now);
/** Something offered at the end. Going on from it, or back, leads to the end again. */
export const sortOpen = (
  draft: SortDraft,
  step: Extract<SortStep, "after" | "notes">,
  now: Ms,
): SortDraft => arrive(draft, goTo(draft.trail, step), now);

const WAY_FOR: Partial<Record<SortCategory, WayOut>> = {
  rubbish: "bin",
  expiredFood: "bin",
  packaging: "recycle",
  junkMail: "recycle",
  papers: "recycle",
};
/**
 * Out today is best: a let-go pile that waits by the door tends to come back in. How it leaves is
 * filled in only when the kind of things says it: nobody has said "donate" yet.
 */
export function defaultPlan(category: SortCategory, today: DateKey) {
  return { way: WAY_FOR[category] ?? null, when: today };
}
export function planDates(today: DateKey): { today: DateKey; tomorrow: DateKey; week: DateKey } {
  return { today, tomorrow: addDays(today, 1), week: addDays(today, 7) };
}

/** Thoughts for "I'm stuck on one thing", best first. `exclude` is what they have seen already. */
export function sortReframes(
  cards: readonly ReframeCard[],
  data: Data,
  draft: Pick<SortDraft, "category" | "beliefs">,
  exclude: readonly Id[] = [],
): ReframeCard[] {
  const route = draft.category === "gifts" ? "gift" : undefined;
  // Mid-sort, nobody has been asked what makes it hard. With keepsakes it is a fair guess.
  const guess: Belief[] = draft.category === "keepsakes" ? ["memory"] : [];
  const beliefs = draft.beliefs.length ? draft.beliefs : guess;
  const { category } = draft;
  return rankReframes(cards, data, { moment: "sort", beliefs, route, category, exclude });
}

/* -------------------------------------------------------------------- saving */

const maybeIdFor = (sortId: Id): Id => `${sortId}-maybe`;

/**
 * Writes the session, its Maybe box, and whatever the practice earned. Saving the same draft again
 * corrects the same records. A session that ended before any sorting has nothing to save.
 */
export function saveSort(data: Data, draft: SortDraft, now: Ms): Change[] {
  if (draft.predicted === null && !draft.trail.includes("sorting")) return [];
  const before = data.sorts[draft.id];
  const boxId = maybeIdFor(draft.id);
  const box = draft.boxed && draft.piles.includes("maybe") ? draft.maybe : null;
  const plan = draft.planned && draft.piles.includes("letGo") ? draft.plan : null;
  const actualSeconds = Math.round(sortedInAll(draft, now) / 1000);
  const what = draft.piles.includes("letGo") ? draft.what?.trim() : "";
  const leaveAlone = draft.tooMuch ? "tooMuch" : draft.leaveAlone;
  const session: SortSession = {
    id: draft.id,
    createdAt: before?.createdAt ?? now,
    updatedAt: now,
    journalDate: before?.journalDate ?? journalDateFor(now),
    area: draft.area.trim(),
    roomId: draft.roomId,
    category: draft.category,
    plannedMinutes: draft.minutes,
    actualSeconds,
    predicted: draft.predicted,
    // The hardest moment can't have been easier than the end.
    peak:
      draft.peak !== null && draft.end !== null && draft.end > draft.peak ? draft.end : draft.peak,
    end: draft.end,
    counts: null,
    beliefs: draft.beliefs,
    hardest: draft.hardest.trim(),
    easier: draft.easier.trim(),
    reframeHelped: draft.reframeHelped,
    letGoPlan: plan?.way
      ? { done: false, ...before?.letGoPlan, way: plan.way, when: plan.when }
      : null,
    ...(what ? { letGoWhat: what } : null),
    ...(draft.piles.length ? { piles: draft.piles } : null),
    maybeBoxId: box ? boxId : null,
    stoppedEarly: actualSeconds * 1000 < draft.minutes * MINUTE_MS,
    // The try in the welcome is saved by the welcome.
    firstTry: false,
    unfinished: draft.unfinished ?? false,
    ...(leaveAlone ? { leaveAlone } : null),
  };
  const saved: Change[] = [put("sorts", session)];
  if (box) saved.push(...createMaybeBox(data, { ...box, id: boxId, sortId: draft.id }, now));
  else if (data.maybeBoxes[boxId]) saved.push(remove("maybeBoxes", boxId));
  return [...saved, ...rewardPractice(applyChanges(data, saved), now)];
}

/**
 * Another spot, with a sort still open. What they did there is saved as it stands, on the day they
 * left it, and the spot is remembered. One that never got as far as sorting is let go.
 */
export function putDownSort(data: Data): Change[] {
  const draft = draftOf<SortDraft>(data, "sort");
  if (!draft) return dropDraft(data, "sort");
  const { updatedAt } = data.drafts.sort!;
  const saved = draft.trail.includes("sorting")
    ? saveSort(
        data,
        { ...draft, timer: stopTimer(draft.timer, updatedAt), unfinished: true },
        updatedAt,
      )
    : [];
  return [...saved, ...dropDraft(data, "sort")];
}

/* ------------------------------------------------------------------ afterwards */

/** What a day can say about the piles of a sort. The words are `pileWords` in content. */
export interface PilesSaid {
  /** What was in the let-go pile, in their words. Blank when they didn't say. */
  what: string;
  /** The spot it came from. The spot is still there: some things from it left. */
  from: string;
  /** They made a keep pile too, so the day doesn't read as if everything went. */
  keptToo: boolean;
}
export const pilesSaid = ({ letGoWhat = "", area, piles = [] }: SortSession): PilesSaid => ({
  what: letGoWhat,
  from: area,
  keptToo: piles.includes("keep"),
});

/** How far it came down by the end that counts as a lot. A guess, not tested. */
const EASED_A_LOT = 3;

export interface HowItWent {
  /** Null when they started without a guess. */
  predicted: Rating10 | null;
  /** The hardest moment, which can't have been easier than the end. */
  peak: Rating10;
  end: Rating10 | null;
  /** How far the hardest moment came in under the guess. Negative when it was harder. */
  easierBy: number | null;
  /**
   * What it did by the end. "rose": they put the end above the hardest moment. A saved session
   * says "stayed" for that, because it holds the end as the hardest.
   */
  eased: "lot" | "little" | "stayed" | "rose" | null;
}

/** The guess against what happened, and where it had got to by the end. Null without a hardest moment. */
export function howItWent({
  predicted,
  peak,
  end,
}: Pick<SortSession, "predicted" | "peak" | "end">): HowItWent | null {
  if (peak === null) return null;
  const hardest = end !== null && end > peak ? end : peak;
  const fell = end === null ? null : peak - end;
  return {
    predicted,
    peak: hardest,
    end,
    easierBy: predicted === null ? null : predicted - hardest,
    eased:
      fell === null
        ? null
        : fell >= EASED_A_LOT
          ? "lot"
          : fell > 0
            ? "little"
            : fell < 0
              ? "rose"
              : "stayed",
  };
}
