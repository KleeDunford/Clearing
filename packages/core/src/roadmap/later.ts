/**
 * What the first evening leaves out: six questions about what gets in the way, on the second day,
 * and on the third how things come in and the rest of the safety questions. Today offers each as
 * one line. They can answer some of it, or none, and put it away for good with one tap.
 */
import { patchMain, profileOf, safetyOf } from "../data";
import { answerSafety } from "../safety";
import { daysBetween, journalDateFor } from "../time";
import type {
  Change,
  Data,
  DateKey,
  HabitKey,
  LaterQuestions,
  Ms,
  Route,
  SafetyAnswer,
  SafetyItem,
} from "../types";
import { roadmapFromAnswers, STICKING_POINTS, stickingOf } from "./habits";
import type { HowOften, StickingPoint } from "./habits";

/**
 * The safety questions of the third day. The first of them was asked on the first evening, and is
 * here for someone who left before it. The full list is on the safety screen.
 */
export const LATER_SAFETY = [
  "paths",
  "exits",
  "stove",
  "heaters",
  "alarms",
] as const satisfies readonly SafetyItem[];
export type LaterSafety = (typeof LATER_SAFETY)[number];

/** "I don't have one" is an answer for these. Every home has doors. */
export const MAY_BE_MISSING: readonly SafetyItem[] = ["stove", "heaters"];

/** `comesIn` is how things usually come in. The others are about safety. */
export type HomeQuestion = "comesIn" | LaterSafety;

/** The questions of the third day that have no answer yet, from here or from anywhere else. */
export function homeQuestions(data: Data): HomeQuestion[] {
  const { answers } = safetyOf(data);
  return [
    ...(profileOf(data).acquires.length ? [] : (["comesIn"] as const)),
    ...LATER_SAFETY.filter((item) => !answers[item]),
  ];
}

/** So many short questions of a kind go on one page. */
const ON_A_PAGE = { habits: 3, home: 4 };

/** The questions as the pages they come on. How things come in has more to read, and a page to itself. */
export function laterPages(data: Data, which: LaterQuestions): (StickingPoint | HomeQuestion)[][] {
  const open: (StickingPoint | HomeQuestion)[] =
    which === "habits" ? [...STICKING_POINTS] : homeQuestions(data);
  const short = open.filter((question) => question !== "comesIn");
  const pages = Math.ceil(short.length / ON_A_PAGE[which]);
  const size = Math.ceil(short.length / pages);
  return [
    ...(short.length < open.length ? [["comesIn" as const]] : []),
    ...Array.from({ length: pages }, (_, i) => short.slice(i * size, (i + 1) * size)),
  ];
}

const isOpen = (data: Data, which: LaterQuestions): boolean =>
  !profileOf(data).asked?.[which] &&
  (which === "habits"
    ? STICKING_POINTS.some((point) => !stickingOf(data)[point])
    : homeQuestions(data).length > 0);

/** The one to offer today, or null. Never two on one day, and none on the first. */
export function laterQuestions(data: Data, today: DateKey): LaterQuestions | null {
  const { audience, onrampDoneAt, roadmap, asked = {} } = profileOf(data);
  if (audience !== "me" || onrampDoneAt === null || !roadmap.length) return null;
  if (Object.values(asked).includes(today)) return null;
  const days = daysBetween(journalDateFor(onrampDoneAt), today);
  // Someone who lets the first one lie still gets the one about safety.
  if (days >= 2 && isOpen(data, "home")) return "home";
  return days >= 1 && isOpen(data, "habits") ? "habits" : null;
}

/* ------------------------------------------------------------------ saving */

/** Each answer is saved as it is given, so leaving half-way loses nothing. */
export function answerSticking(
  data: Data,
  point: StickingPoint,
  answer: HowOften,
  now: Ms,
): Change[] {
  const answers = { ...profileOf(data).answers, [point]: answer };
  return [patchMain(data, "profile", { answers }, now)];
}

export const answerComesIn = (data: Data, acquires: Route[], now: Ms): Change[] => [
  patchMain(data, "profile", { acquires }, now),
];

/** The same as an answer on the safety list, and a "no" puts "Keep the way clear" first. */
export function answerLaterSafety(
  data: Data,
  item: LaterSafety,
  answer: SafetyAnswer,
  now: Ms,
): Change[] {
  const changes = answerSafety(data, item, answer, now);
  if (answer !== "problem") return changes;
  const { roadmap, settled = [] } = profileOf(data);
  return [
    ...changes,
    patchMain(
      data,
      "profile",
      { roadmap: safeFirst(roadmap), settled: settled.filter((h) => h !== "safe") },
      now,
    ),
  ];
}

/**
 * The end of the questions, or "put this away". Either way they are not offered again. With `use`,
 * the answers about what gets in the way decide the order of the roadmap.
 */
export function closeLater(data: Data, which: LaterQuestions, use: boolean, now: Ms): Change[] {
  const today = journalDateFor(now);
  const { asked } = profileOf(data);
  const order =
    use && which === "habits" && Object.keys(stickingOf(data)).length
      ? { roadmap: roadmapFromAnswers(data).map((s) => s.habit), roadmapAskedOn: today }
      : {};
  return [patchMain(data, "profile", { ...order, asked: { ...asked, [which]: today } }, now)];
}

/** "Keep the way clear" first, and the others in the order they were. */
export const safeFirst = (order: readonly HabitKey[]): HabitKey[] => [
  "safe",
  ...order.filter((h) => h !== "safe"),
];
