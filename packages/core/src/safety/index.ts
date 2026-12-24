/**
 * The safety check (S9, X1). Safety comes before every other goal (F15). Nothing here blocks
 * anything: it puts problems first and says when to offer Help.
 */
import { checkInWorry } from "../check-in";
import { patchMain, safetyOf } from "../data";
import { finishSteps, reopenSteps } from "../rooms";
import { journalDateFor } from "../time";
import type { Change, Data, DateKey, Ms, Safety, SafetyAnswer, SafetyItem } from "../types";
import { letterStepNow, openLetter, toldAnotherDay } from "./letter";

export * from "./letter";
export { safetyNotes, type SafetyNote } from "./notes";

/**
 * The order they are asked in, and the order problems are listed in: the ways out, the paths and the
 * stove first. The last one is not a place at home: a letter has a page of its own.
 */
export const SAFETY_ITEMS: readonly SafetyItem[] = [
  "exits",
  "paths",
  "stove",
  "stairs",
  "heaters",
  "alarms",
  "outlets",
  "water",
  "bathroom",
  "bed",
  "housing",
];
/** The ten places to look at. */
export const SAFETY_PLACES: readonly SafetyItem[] = SAFETY_ITEMS.filter((i) => i !== "housing");

/**
 * Saves one answer, whoever asks: the list, the welcome or a lesson. Going from a problem to fine is
 * a fix, and keeps its date. When something that was fine becomes a problem, its first steps start
 * again. An answer taken back on the same day was a slip, and loses them nothing. When there is no
 * letter any more, the one that was open is behind them.
 */
export function answerSafety(
  data: Data,
  item: SafetyItem,
  answer: SafetyAnswer,
  now: Ms,
): Change[] {
  const { answers, fixedAt, again, notQuite, letters } = safetyOf(data);
  const { [item]: fixedBefore, ...others } = fixedAt;
  const { [item]: _round, ...rounds } = notQuite ?? {};
  const fixed = answer !== "ok" ? undefined : answers[item] === "problem" ? now : fixedBefore;
  const sameDay = !!fixedBefore && journalDateFor(fixedBefore) === journalDateFor(now);
  const anew = answer === "problem" && answers[item] === "ok" && !sameDay;
  const noLetter = item === "housing" && answer !== "problem" ? openLetter(data) : null;
  return [
    patchMain(
      data,
      "safety",
      {
        answers: { ...answers, [item]: answer },
        fixedAt: fixed === undefined ? others : { ...others, [item]: fixed },
        ...(anew ? { again: { ...again, [item]: now } } : null),
        // Put right, or not right any more: either way it is no longer the one that waits.
        ...(answer !== answers[item] && notQuite ? { notQuite: rounds } : null),
        ...(noLetter && letters
          ? { letters: [...letters.slice(0, -1), { ...noLetter, settledAt: now }] }
          : null),
      },
      now,
    ),
  ];
}

/** Takes a fix back, a tap by accident. The steps they had done for it stay done. */
export function notFixedYet(data: Data, item: SafetyItem, now: Ms): Change[] {
  const { answers, fixedAt } = safetyOf(data);
  if (!fixedAt[item]) return [];
  const { [item]: _fixed, ...others } = fixedAt;
  return [
    patchMain(data, "safety", { answers: { ...answers, [item]: "problem" }, fixedAt: others }, now),
  ];
}

/* ------------------------------------------------------------- in a lesson */

/**
 * What an answer in a lesson says about something on this list. The others say nothing. A tight path
 * is one to work on: they know what it is like. Of two that say the same the first is the one for a
 * "no" on the list.
 */
const SAID: Record<string, { item: SafetyItem; says: Record<string, SafetyAnswer> }> = {
  "safety.paths": { item: "paths", says: { clear: "ok", blocked: "problem", tight: "problem" } },
  "safety.alarms": { item: "alarms", says: { work: "ok", reach: "unsure", silent: "problem" } },
};

/**
 * Saves what they said about it in a lesson, as if they had said it on the list: there is one answer,
 * and the last one counts. `savesTo` is what the question in the lesson is for. An answer such as
 * "I'd rather not say" leaves the list as it is.
 */
export function sayInLesson(data: Data, savesTo: string, said: string, now: Ms): Change[] {
  const { item, says } = SAID[savesTo] ?? {};
  const answer = says?.[said];
  if (!item || !answer || answer === safetyOf(data).answers[item]) return [];
  return answerSafety(data, item, answer, now);
}

/**
 * The answer a lesson shows as theirs: what they said there, while the list still says the same, and
 * otherwise what the list says now. "" when the list has "I'm not sure": the lesson would put it
 * another way, and those are words they never said. Null when nobody has asked them yet.
 */
export function saidInLesson(data: Data, savesTo: string, said = ""): string | null {
  const { item, says = {} } = SAID[savesTo] ?? {};
  const now = item && safetyOf(data).answers[item];
  if (!now) return null;
  if (says[said] === now) return said;
  if (now === "unsure") return says[said] ? "" : said;
  return Object.keys(says).find((value) => says[value] === now) ?? null;
}

/* ----------------------------------------------------------- the first steps */

/** Everything they ever did for it. What counts now is what they did since the steps last started. */
const allDone = (data: Data, item: SafetyItem) => safetyOf(data).stepsDone?.[item] ?? [];
const doneFor = (data: Data, item: SafetyItem) => {
  const from = safetyOf(data).again?.[item] ?? 0;
  return allDone(data, item).filter((s) => s.doneAt > from);
};
const saveDone = (
  data: Data,
  item: SafetyItem,
  done: NonNullable<NonNullable<Safety["stepsDone"]>[SafetyItem]>,
  now: Ms,
) => patchMain(data, "safety", { stepsDone: { ...safetyOf(data).stepsDone, [item]: done } }, now);

/** Which of the first steps for a problem are still to do. `steps` are its words, in order. */
export function safetyStepsLeft(
  data: Data,
  item: SafetyItem,
  steps: readonly string[],
): readonly string[] {
  const done = new Set(doneFor(data, item).map((s) => s.text));
  return steps.filter((step) => !done.has(step));
}

export interface SafetyStepNow {
  text: string;
  /** "Step 2 of 5". */
  at: number;
  of: number;
}

/** The step they are on: the first that is still to do. Null when they have done them all. */
export function safetyStepNow(
  data: Data,
  item: SafetyItem,
  steps: readonly string[],
): SafetyStepNow | null {
  const [text] = safetyStepsLeft(data, item, steps);
  return text === undefined ? null : { text, at: steps.indexOf(text) + 1, of: steps.length };
}

/** One step done. Where the same step waits on a room's list, it is ticked off there too. */
export function doSafetyStep(data: Data, item: SafetyItem, text: string, now: Ms): Change[] {
  if (doneFor(data, item).some((s) => s.text === text)) return finishSteps(data, [text], now);
  return [
    saveDone(data, item, [...allDone(data, item), { text, doneAt: now }], now),
    ...finishSteps(data, [text], now),
  ];
}

/** Takes that back, and only the ticks it made in the rooms. */
export function undoSafetyStep(data: Data, item: SafetyItem, text: string, now: Ms): Change[] {
  const step = doneFor(data, item).find((s) => s.text === text);
  if (!step) return [];
  return [
    saveDone(
      data,
      item,
      allDone(data, item).filter((s) => s !== step),
      now,
    ),
    ...reopenSteps(data, [text], step.doneAt, now),
  ];
}

/**
 * "Not quite", after the last step. It stays on the list, and its steps start again behind whatever
 * else is open there: one round is often not enough, and going round again tomorrow is no way to
 * start a day. Everything they did stays kept.
 */
export function safetyNotQuite(data: Data, item: SafetyItem, now: Ms): Change[] {
  const { answers, again, notQuite } = safetyOf(data);
  if (answers[item] !== "problem") return [];
  return [
    patchMain(
      data,
      "safety",
      { again: { ...again, [item]: now }, notQuite: { ...notQuite, [item]: now } },
      now,
    ),
  ];
}
/** Takes "not quite" back. `before` is everything as it was when they pressed it. */
export function undoSafetyNotQuite(data: Data, before: Data, now: Ms): Change[] {
  const { again = {}, notQuite = {} } = safetyOf(before);
  return [patchMain(data, "safety", { again, notQuite }, now)];
}

/* ------------------------------------------------------------ what comes next */

export interface SafetyNow {
  item: SafetyItem;
  /** A problem has its steps. One they weren't sure about has its question: go and look. */
  state: "problem" | "unsure";
  /** It comes before the lessons. The others are there too, further down. */
  leads: boolean;
  /** Its page. For a letter that is the letter's own. */
  route: string;
}

/** What comes before the rest: the way out, the ways to it, and the stove. */
const FIRST: readonly SafetyItem[] = ["exits", "paths", "stove"];
/** What could keep someone from getting out. It leads, with or without a letter. */
const WAY_OUT: readonly SafetyItem[] = ["exits", "paths", "stairs"];

/**
 * Everything on the list that isn't right or that they weren't sure about, in the order to take it
 * up. This is the one order there is: Today, Rooms, the list and the lessons all go by it.
 *
 * What they know isn't right always comes before what is worth a look. In each of the two the way
 * out is first, then the first step of a letter, then the paths and the stove, then the rest of the
 * letter, then the others. What they went through once and isn't right yet goes behind those, and
 * what they put off today behind that.
 *
 * Nothing about a letter is here while there is nothing left to do for it.
 */
export function safetyOpen(data: Data, today: DateKey): SafetyNow[] {
  const { answers, notQuite = {}, putOff = {} } = safetyOf(data);
  const letter = answers.housing === "problem";
  const step = letterStepNow(data, today);
  const there = openLetter(data);
  // Its first step, saying who it is from, and telling somebody that the day has moved: a minute each.
  const soon = !step || step.at === 1 || (step.step === "someone" && toldAnotherDay(there!));
  const place = (item: SafetyItem, state: SafetyNow["state"]) => {
    const later = putOff[item] === today ? 200 : notQuite[item] ? 100 : 0;
    const group = (state === "unsure" ? 1000 : 0) + later;
    if (item === "housing" && letter) return group + (soon ? 1 : 4);
    if (FIRST.includes(item)) return group + [0, 2, 3][FIRST.indexOf(item)]!;
    return group + 10 + SAFETY_ITEMS.indexOf(item);
  };
  const open = SAFETY_ITEMS.flatMap((item): SafetyNow[] => {
    const state = answers[item];
    if (state !== "problem" && state !== "unsure") return [];
    if (item === "housing" && there && !step) return [];
    const urgent = letter
      ? item === "housing" || FIRST.includes(item)
      : state === "problem" && WAY_OUT.includes(item);
    return [
      {
        item,
        state,
        leads: urgent && !notQuite[item],
        route: item === "housing" ? "/safety/letter" : `/safety?item=${item}`,
      },
    ];
  });
  return open.sort((a, b) => place(a.item, a.state) - place(b.item, b.state));
}

/**
 * The one thing about their home for Today: the next that is open. It is there as long as anything
 * is, because it is their home and they said so. Null when all of it is right, and once each open
 * thing has been put off today.
 */
export function safetyForToday(data: Data, today: DateKey): SafetyNow | null {
  const { putOff = {} } = safetyOf(data);
  return safetyOpen(data, today).find(({ item }) => putOff[item] !== today) ?? null;
}

/** "Not today", for this one thing. It is back tomorrow, and nothing says that it waited. */
export const safetyNotToday = (data: Data, item: SafetyItem, now: Ms): Change[] => [
  patchMain(
    data,
    "safety",
    { putOff: { ...safetyOf(data).putOff, [item]: journalDateFor(now) } },
    now,
  ),
];
/** Takes "not today" back. */
export function undoSafetyNotToday(data: Data, item: SafetyItem, now: Ms): Change[] {
  const { [item]: was, ...putOff } = safetyOf(data).putOff ?? {};
  return was ? [patchMain(data, "safety", { putOff }, now)] : [];
}

export type SafetyState = "problem" | "unsure" | "unanswered" | "fixed" | "ok" | "na";
const STATES: SafetyState[] = ["problem", "unsure", "unanswered", "fixed", "ok", "na"];

export interface SafetyStep {
  item: SafetyItem;
  state: SafetyState;
}

/**
 * Every item with where it stands: problems, then not sure, then not asked yet, then the rest. What
 * comes first of what is open is in `safetyOpen`.
 */
export function safetySteps(data: Data): SafetyStep[] {
  const { answers, fixedAt } = safetyOf(data);
  const steps = SAFETY_ITEMS.map((item): SafetyStep => {
    const answer = answers[item] ?? "unanswered";
    return { item, state: answer === "ok" && fixedAt[item] ? "fixed" : answer };
  });
  return steps.sort((a, b) => STATES.indexOf(a.state) - STATES.indexOf(b.state));
}

const SUPPORT_ITEMS = [
  "exits",
  "heaters",
  "stove",
  "alarms",
  "outlets",
  "water",
  "bathroom",
  "housing",
] as const satisfies readonly SafetyItem[];

export type SupportReason = (typeof SUPPORT_ITEMS)[number] | "distress" | "life";

/**
 * Why a screen could offer Help, most pressing first. Empty when there is no reason to. An offer
 * and nothing more: the person can always carry on (X2, X3).
 */
export function supportNeeded(data: Data): SupportReason[] {
  const { answers } = safetyOf(data);
  return [...SUPPORT_ITEMS.filter((item) => answers[item] === "problem"), ...checkInWorry(data)];
}
