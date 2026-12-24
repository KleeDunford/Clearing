/**
 * The habit roadmap: five habits, biggest sticking point first. Never a score or a type (P5).
 * It starts from what they said when the app was new, the person can reorder it at any time, and
 * their own notes can lead to one gentle suggestion now and then.
 *
 * Every number in LIMITS is a guess that nobody has tested yet (P11).
 */
import { list, patchMain, profileOf, safetyOf } from "../data";
import { somethingCameIn } from "../reflect/ordered";
import { letterDates } from "../safety/letter";
import { daysBetween, journalDateFor } from "../time";
import type {
  Change,
  Data,
  DateKey,
  HabitKey,
  Ms,
  Profile,
  SafetyAnswer,
  SafetyItem,
} from "../types";

/** The order for someone with no sticking point yet: the evening look-back comes first. */
export const HABITS: readonly HabitKey[] = ["reflect", "pause", "sort", "place", "safe"];

/** Six plain questions, asked on the second day, in this order. */
export const STICKING_POINTS = [
  "incoming",
  "deciding",
  "noPlace",
  "gettingAround",
  "thread",
  "unaware",
] as const;
export type StickingPoint = (typeof STICKING_POINTS)[number];
export type HowOften = "often" | "sometimes" | "rarely";

const HABIT_FOR: Record<StickingPoint, HabitKey> = {
  incoming: "pause",
  deciding: "sort",
  noPlace: "place",
  gettingAround: "safe",
  thread: "reflect",
  unaware: "reflect",
};

/**
 * Between equal answers. "Keep the way clear" comes last here: when everything is hard, that alone
 * says nothing about danger. An answer about safety does, and it goes before all of these.
 */
const TIE_ORDER: readonly HabitKey[] = ["pause", "sort", "place", "reflect", "safe"];

/**
 * What could block a way out, cause a fall or start a fire, most pressing first. A "no" to one of
 * these puts "safe" first, whatever else they said (X1).
 */
export const URGENT: readonly SafetyItem[] = [
  "exits",
  "paths",
  "stairs",
  "stove",
  "heaters",
  "alarms",
];

const LIMITS = {
  /** Days after the first run, and after the last change or offer, before suggesting anything. */
  settleIn: 14,
  askAgain: 28,
  window: 28,
  /** Something came in on this many days out of this many. */
  cameInDays: 4,
  cameInWindow: 14,
  /** "Where will it live?" answered "no" this many times. */
  noSpot: 3,
  /** Their last sorts, this many in a row, felt this hard. */
  hardSorts: 2,
  hardAt: 7,
} as const;

export interface RoadmapAnswers {
  sticking: Partial<Record<StickingPoint, HowOften>>;
  safety: Partial<Record<SafetyItem, SafetyAnswer>>;
}
/** Why a habit sits where it does. `next` means they said nothing that moves it. */
export type RoadmapReason = StickingPoint | "safetyAnswer" | "next";
export interface RoadmapStep {
  habit: HabitKey;
  reason: RoadmapReason;
}

const WEIGHT: Record<HowOften, number> = { often: 2, sometimes: 1, rarely: 0 };

/** All five habits, always. */
export function buildRoadmap({ sticking, safety }: RoadmapAnswers): RoadmapStep[] {
  const steps = HABITS.map((habit) => {
    let weight = 0;
    let reason: RoadmapReason = "next";
    for (const point of STICKING_POINTS) {
      const w = WEIGHT[sticking[point] ?? "rarely"];
      if (HABIT_FOR[point] === habit && w > weight) [weight, reason] = [w, point];
    }
    if (habit === "safe" && URGENT.some((item) => safety[item] === "problem"))
      [weight, reason] = [3, "safetyAnswer"];
    return { habit, reason, weight };
  });
  const place = (s: { habit: HabitKey; weight: number }) =>
    (s.weight ? TIE_ORDER : HABITS).indexOf(s.habit);
  return steps
    .sort((a, b) => b.weight - a.weight || place(a) - place(b))
    .map(({ habit, reason }) => ({ habit, reason }));
}

/** What they have answered so far of the six questions. */
export function stickingOf(data: Data): RoadmapAnswers["sticking"] {
  const { answers } = profileOf(data);
  return Object.fromEntries(
    STICKING_POINTS.flatMap((p) => {
      const answer = answers[p];
      return typeof answer === "string" && answer in WEIGHT ? [[p, answer]] : [];
    }),
  );
}

/** The roadmap their answers lead to, with the reason for each habit. */
export const roadmapFromAnswers = (data: Data): RoadmapStep[] =>
  buildRoadmap({ sticking: stickingOf(data), safety: safetyOf(data).answers });

/** The saved roadmap in the person's order, with the reason for each habit. */
export function roadmapOf(data: Data): RoadmapStep[] {
  const reasons = roadmapFromAnswers(data);
  return profileOf(data).roadmap.map((habit) => ({
    habit,
    reason: reasons.find((r) => r.habit === habit)?.reason ?? "next",
  }));
}

/** Moves a habit one place up (-1) or down (1). At the ends it stays where it is. */
export function moveHabit(order: readonly HabitKey[], habit: HabitKey, by: -1 | 1): HabitKey[] {
  const next = [...order];
  const from = next.indexOf(habit);
  const to = from + by;
  if (from < 0 || to < 0 || to >= next.length) return next;
  next.splice(from, 1);
  next.splice(to, 0, habit);
  return next;
}

/** Saves the person's own order. Anything that isn't all five habits once is ignored. */
export function reorderRoadmap(data: Data, order: readonly HabitKey[], now: Ms): Change[] {
  const complete = order.length === HABITS.length && HABITS.every((h) => order.includes(h));
  if (!complete) return [];
  return [
    patchMain(data, "profile", { roadmap: [...order], roadmapAskedOn: journalDateFor(now) }, now),
  ];
}

/** The habit being built now: the first that hasn't settled. Null once all of them have. */
export function habitInFocus(data: Data): HabitKey | null {
  const { roadmap, settled = [] } = profileOf(data);
  return roadmap.find((h) => !settled.includes(h)) ?? null;
}

/**
 * "This one feels settled." Theirs to say, at any time and about any habit. Nothing is closed by
 * it: the roadmap goes on to the next one, and they can take it back.
 */
export function settleHabit(data: Data, habit: HabitKey, settled: boolean, now: Ms): Change[] {
  const others = (profileOf(data).settled ?? []).filter((h) => h !== habit);
  return [
    patchMain(
      data,
      "profile",
      {
        settled: settled ? [...others, habit] : others,
        roadmapAskedOn: journalDateFor(now),
      },
      now,
    ),
  ];
}

/* ---------------------------------------------------------- their own notes */

/** The days someone practised a habit. What happened on those days makes no difference. */
export function practiceDates(data: Data, habit: HabitKey): Set<DateKey> {
  const steps = (safety: boolean) =>
    list(data, "rooms").flatMap((r) =>
      r.steps.flatMap((s) => (s.safety === safety && s.doneAt ? [journalDateFor(s.doneAt)] : [])),
    );
  switch (habit) {
    case "reflect":
      return new Set(Object.keys(data.reflections));
    case "pause":
      return new Set(list(data, "pauses").map((p) => p.journalDate));
    case "sort":
      return new Set(list(data, "sorts").map((s) => s.journalDate));
    case "place":
      return new Set(steps(false));
    case "safe":
      return new Set([
        ...steps(true),
        ...Object.values(safetyOf(data).fixedAt).map((at) => journalDateFor(at)),
        ...Object.values(safetyOf(data).stepsDone ?? {}).flatMap((done) =>
          done.map((s) => journalDateFor(s.doneAt)),
        ),
        ...letterDates(data),
      ]);
  }
}

/** Pressing safety problems they named and have not fixed. A fix changes the answer to "ok". */
export function openSafetyProblems(data: Data): SafetyItem[] {
  const { answers } = safetyOf(data);
  return URGENT.filter((item) => answers[item] === "problem");
}

export interface RoadmapSuggestion {
  /** The habit to put first. */
  habit: HabitKey;
  reason: "cameIn" | "noSpot" | "hardToDecide";
}

/**
 * At most one suggestion, and never more than one a month, when their own notes point to a
 * different first habit. Days without notes are never a reason. (Moving on from a habit that has
 * settled is a separate offer, made in needless/. Something unsafe at home needs no suggestion: it
 * has a place of its own on Today until it is fixed.)
 */
export function suggestRoadmapChange(data: Data, today: DateKey): RoadmapSuggestion | null {
  const profile = profileOf(data);
  const { roadmapAskedOn: asked, onrampDoneAt } = profile;
  if (profile.audience !== "me" || !profile.roadmap.length || !onrampDoneAt) return null;
  if (daysBetween(journalDateFor(onrampDoneAt), today) < LIMITS.settleIn) return null;
  if (asked && daysBetween(asked, today) < LIMITS.askAgain) return null;
  const sign = strongestSign(data, today);
  return sign && sign.habit !== habitInFocus(data) ? sign : null;
}

function strongestSign(data: Data, today: DateKey): RoadmapSuggestion | null {
  const recent = (date: DateKey, days: number = LIMITS.window) =>
    date <= today && daysBetween(date, today) < days;
  const cameIn = list(data, "reflections").filter(
    (r) => somethingCameIn(data, r) && recent(r.id, LIMITS.cameInWindow),
  );
  if (cameIn.length >= LIMITS.cameInDays) return { habit: "pause", reason: "cameIn" };

  const noSpot = list(data, "pauses").filter(
    (p) => p.answers.whereLive === "no" && recent(p.journalDate),
  );
  if (noSpot.length >= LIMITS.noSpot) return { habit: "place", reason: "noSpot" };

  const lastSorts = list(data, "sorts")
    .filter((s) => recent(s.journalDate))
    .slice(-LIMITS.hardSorts);
  const allHard = lastSorts.every((s) => (s.peak ?? s.end ?? 0) >= LIMITS.hardAt);
  return lastSorts.length === LIMITS.hardSorts && allHard
    ? { habit: "sort", reason: "hardToDecide" }
    : null;
}

/** Yes puts the habit first and back in focus. Either way, it won't ask again for a month. */
export function answerRoadmapSuggestion(
  data: Data,
  { habit }: RoadmapSuggestion,
  accepted: boolean,
  now: Ms,
): Change[] {
  const { roadmap, settled = [] } = profileOf(data);
  const change: Partial<Profile> = accepted
    ? {
        roadmap: [habit, ...roadmap.filter((h) => h !== habit)],
        settled: settled.filter((h) => h !== habit),
      }
    : {};
  return [patchMain(data, "profile", { ...change, roadmapAskedOn: journalDateFor(now) }, now)];
}
