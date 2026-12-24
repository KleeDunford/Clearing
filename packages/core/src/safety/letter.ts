/**
 * A letter about their home, or an inspection. It can come from a landlord, a city or a court, and
 * it may have a day in it. The app keeps who it is from and that day, knows what comes first, and
 * asks once how the day went (E17). It never counts the days that are left.
 */
import { list, patchMain, put, safetyOf, settingsOf } from "../data";
import { addDays, journalDateFor } from "../time";
import type {
  Change,
  Data,
  DateKey,
  Letter,
  LetterFrom,
  LetterStepId,
  LetterWent,
  Ms,
  Safety,
} from "../types";

/** The last one, open or behind them. Null when there has never been one. */
export const lastLetter = (data: Data): Letter | null => safetyOf(data).letters?.at(-1) ?? null;

/** The one that is open. Null when there is none, or when it is behind them. */
export function openLetter(data: Data): Letter | null {
  const letter = lastLetter(data);
  return letter && !letter.settledAt ? letter : null;
}

/** The safety list says the same as the letters do: there is one that is open, or there isn't. */
const save = (data: Data, letters: Letter[], more: Partial<Safety>, now: Ms): Change[] => [
  patchMain(data, "safety", { letters, ...more }, now),
];
const others = (data: Data) => (safetyOf(data).letters ?? []).slice(0, -1);

/**
 * Saves a new letter, or changes the one that is open. Everything done about it stays done. When its
 * day moves, whoever was asked to come has to hear the new one, and a Maybe box that was to come up
 * the day before moves with it.
 */
export function saveLetter(
  data: Data,
  { from, day, about }: { from: LetterFrom; day: DateKey | null; about?: string },
  now: Ms,
): Change[] {
  const open = openLetter(data);
  const { answers, fixedAt, letters = [] } = safetyOf(data);
  const { housing: _fixed, ...fixed } = fixedAt;
  const was = open?.day && open.day !== day ? open.day : null;
  // A new day for one that is over, before they said how it went: that visit has been.
  const over = was && was < journalDateFor(now) ? was : null;
  const letter: Letter = {
    ...(open ?? { savedAt: now, done: [] }),
    ...(open && was ? { done: open.done.map((d) => withDay(d, was)) } : null),
    ...(over ? { went: [...(open?.went ?? []), { day: over, how: null, at: now }] } : null),
    from,
    day,
    about: (about ?? open?.about ?? "").trim(),
  };
  return [
    ...save(
      data,
      [...(open ? others(data) : letters), letter],
      { answers: { ...answers, housing: "problem" }, fixedAt: fixed },
      now,
    ),
    ...(was && day ? moveBoxes(data, was, day, now) : []),
  ];
}

/** Whoever was asked was told the day it was then. */
const withDay = (done: Letter["done"][number], day: DateKey): Letter["done"][number] =>
  done.step === "someone" ? { day, ...done } : done;

/** The Maybe boxes that were set to the day before `was`. One that has come up stays as it is. */
function moveBoxes(data: Data, was: DateKey, day: DateKey, now: Ms): Change[] {
  const today = journalDateFor(now);
  const before = addDays(day, -1);
  return list(data, "maybeBoxes")
    .filter(
      (box) =>
        (box.outcome === null || box.outcome === "waitMore") &&
        box.revisitOn === addDays(was, -1) &&
        box.revisitOn > today,
    )
    .map((box) =>
      put("maybeBoxes", { ...box, revisitOn: before > today ? before : today, updatedAt: now }),
    );
}

/** Takes the open letter out again, with all it holds. */
export function removeLetter(data: Data, now: Ms): Change[] {
  if (!openLetter(data)) return [];
  const { housing: _asked, ...answers } = safetyOf(data).answers;
  return save(data, others(data), { answers }, now);
}

/** It is behind them, whichever way it went. */
export function settleLetter(data: Data, now: Ms): Change[] {
  const open = openLetter(data);
  return open ? settled(data, open, now) : [];
}
function settled(data: Data, letter: Letter, now: Ms): Change[] {
  const { answers, fixedAt } = safetyOf(data);
  return save(
    data,
    [...others(data), { ...letter, settledAt: now }],
    { answers: { ...answers, housing: "ok" }, fixedAt: { ...fixedAt, housing: now } },
    now,
  );
}

/* ------------------------------------------------------------------- its day */

/** The day of the inspection or the hearing. Null when there is no letter, or no day in it. */
export const letterDay = (data: Data): DateKey | null => openLetter(data)?.day ?? null;

/**
 * What stands under the greeting on Today, from the moment they saved it and on the day itself.
 * Null the day after, and while names are hidden: somebody else may see this screen.
 */
export function letterOnToday(
  data: Data,
  today: DateKey,
): { from: LetterFrom; day: DateKey } | null {
  const letter = openLetter(data);
  if (!letter?.day || letter.day < today || settingsOf(data).discreet) return null;
  return { from: letter.from, day: letter.day };
}

/**
 * The inspection or the hearing on this day, with what they wrote about it. For the day itself, and
 * for the evening before. Null while names are hidden, as over it.
 */
export function visitOn(data: Data, date: DateKey): Pick<Letter, "from" | "about"> | null {
  const letter = openLetter(data);
  return letter?.day === date && !settingsOf(data).discreet
    ? { from: letter.from, about: letter.about }
    : null;
}

/**
 * They said that somebody is coming back, and there is no new day yet. It stays on Today until there
 * is one, or until it is settled.
 */
export function letterComesBack(data: Data): Pick<Letter, "from"> | null {
  const letter = openLetter(data);
  const back = !!letter && isBetween(letter) && letter.went?.at(-1)?.how === "back";
  return back && !settingsOf(data).discreet ? { from: letter.from } : null;
}

/** Its day is over, they have said how it went or skipped it, and there is no new day. */
export const isBetween = ({ day, went }: Pick<Letter, "day" | "went">): boolean =>
  !day && !!went?.length;

/**
 * There is something about a letter to get ready for, or to hear more about. Not once its day is
 * over and they'd rather not say how it went: then nothing is asked, and nothing waits for it.
 */
export function letterWaits(data: Data): boolean {
  const letter = openLetter(data);
  const skipped = !!letter && isBetween(letter) && letter.went?.at(-1)?.how === null;
  return safetyOf(data).answers.housing === "problem" && !skipped;
}

/** The letter whose day is behind them, until they have said how it went or that they'd rather not. */
export function letterToAskAbout(data: Data, today: DateKey): Letter | null {
  const letter = openLetter(data);
  return letter?.day && letter.day < today ? letter : null;
}

/**
 * How it went. "It passed" puts the letter behind them. After anything else it stays open, without
 * a day until they give it a new one. Null is "skip", and it is not asked again either.
 */
export function sayHowItWent(data: Data, how: LetterWent | null, now: Ms): Change[] {
  const open = openLetter(data);
  if (!open?.day) return [];
  const letter = { ...open, went: [...(open.went ?? []), { day: open.day, how, at: now }] };
  if (how === "passed") return settled(data, letter, now);
  return save(data, [...others(data), { ...letter, day: null }], {}, now);
}

/* ----------------------------------------------------------------- its steps */

/** What there is to do, in order. Nothing about a court for a letter that isn't from one. */
const STEPS: Record<LetterFrom, readonly LetterStepId[]> = {
  landlord: ["note", "names", "someone", "list"],
  city: ["call", "note", "names", "someone", "list"],
  court: ["clerk", "legal", "answer", "someone", "list"],
  unsure: ["who", "legal", "names", "someone", "list"],
};
export function letterSteps({ from, day }: Pick<Letter, "from" | "day">): readonly LetterStepId[] {
  return STEPS[from].filter((step) => step !== "someone" || day);
}

const lastDone = (letter: Letter, step: LetterStepId) =>
  letter.done.filter((d) => d.step === step).at(-1);

/**
 * What they have done of them, and it stays done. Two are for one visit, and are there again once
 * the next one has its day: having the list ready, and asking somebody to be there. That one is also
 * there again when the day moves.
 */
export function letterStepsDone(letter: Letter): readonly LetterStepId[] {
  const visit = letter.day ? (letter.went?.at(-1)?.at ?? 0) : 0;
  return letterSteps(letter).filter((step) => {
    const done = lastDone(letter, step);
    if (!done) return false;
    if (step === "someone") return done.doneAt > visit && (done.day ?? letter.day) === letter.day;
    return step !== "list" || done.doneAt > visit;
  });
}

/**
 * The day that somebody was asked to come on, when it has moved since: they have to hear the new
 * one. Null when nobody was asked, and for a visit that has been.
 */
export function toldAnotherDay(letter: Letter): DateKey | null {
  const { day = null, doneAt = 0 } = lastDone(letter, "someone") ?? {};
  const visit = letter.went?.at(-1)?.at ?? 0;
  return letter.day && day !== letter.day && doneAt > visit ? day : null;
}

export interface LetterStepNow {
  step: LetterStepId;
  /** "Step 2 of 4". */
  at: number;
  of: number;
}

/**
 * The step they are on. Null without a letter, and when they have done them all. They are there to
 * get ready: none on the day itself, and none after it until there is a new day.
 */
export function letterStepNow(data: Data, today: DateKey): LetterStepNow | null {
  const letter = openLetter(data);
  if (!letter || isBetween(letter) || (letter.day && letter.day <= today)) return null;
  const steps = letterSteps(letter);
  const done = letterStepsDone(letter);
  const step = steps.find((s) => !done.includes(s));
  return step ? { step, at: steps.indexOf(step) + 1, of: steps.length } : null;
}

export function doLetterStep(data: Data, step: LetterStepId, now: Ms): Change[] {
  const open = openLetter(data);
  if (!open || letterStepsDone(open).includes(step)) return [];
  const done = {
    step,
    doneAt: now,
    ...(step === "someone" && open.day ? { day: open.day } : null),
  };
  return save(data, [...others(data), { ...open, done: [...open.done, done] }], {}, now);
}

/** Takes that back. */
export function undoLetterStep(data: Data, step: LetterStepId, now: Ms): Change[] {
  const open = openLetter(data);
  if (!open || !letterStepsDone(open).includes(step)) return [];
  const last = open.done.map((d) => d.step).lastIndexOf(step);
  const letter = { ...open, done: open.done.filter((_, i) => i !== last) };
  return save(data, [...others(data), letter], {}, now);
}

/** The days on which they did something about a letter. */
export const letterDates = (data: Data): DateKey[] =>
  (safetyOf(data).letters ?? []).flatMap((l) => l.done.map((d) => journalDateFor(d.doneAt)));
