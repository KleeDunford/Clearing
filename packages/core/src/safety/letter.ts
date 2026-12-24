/**
 * A letter about their home, or an inspection. It can come from a landlord, a city or a court, and
 * it may have a day in it. The app keeps who it is from and that day, knows what comes first, and
 * asks once how the day went (E17). It never counts the days that are left.
 */
import { patchMain, safetyOf, settingsOf } from "../data";
import { journalDateFor } from "../time";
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

/** Saves a new letter, or changes the one that is open. Everything done about it stays done. */
export function saveLetter(
  data: Data,
  { from, day, about }: { from: LetterFrom; day: DateKey | null; about?: string },
  now: Ms,
): Change[] {
  const open = openLetter(data);
  const { answers, fixedAt, letters = [] } = safetyOf(data);
  const { housing: _fixed, ...fixed } = fixedAt;
  const letter: Letter = {
    ...(open ?? { savedAt: now, done: [] }),
    from,
    day,
    about: (about ?? open?.about ?? "").trim(),
  };
  return save(
    data,
    [...(open ? others(data) : letters), letter],
    { answers: { ...answers, housing: "problem" }, fixedAt: fixed },
    now,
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
/** These are for one day. When there is a new day, they are there again. */
const FOR_THE_DAY: readonly LetterStepId[] = ["someone", "list"];

export function letterSteps({ from, day }: Pick<Letter, "from" | "day">): readonly LetterStepId[] {
  return STEPS[from].filter((step) => step !== "someone" || day);
}

/** What they have done of them. */
export function letterStepsDone(letter: Letter): readonly LetterStepId[] {
  const newDay = letter.went?.at(-1)?.at ?? 0;
  const counts = (step: LetterStepId, doneAt: Ms) => !FOR_THE_DAY.includes(step) || doneAt > newDay;
  return letterSteps(letter).filter((step) =>
    letter.done.some((d) => d.step === step && counts(step, d.doneAt)),
  );
}

export interface LetterStepNow {
  step: LetterStepId;
  /** "Step 2 of 4". */
  at: number;
  of: number;
}

/**
 * The step they are on. Null without a letter, when they have done them all, and once its day is
 * behind them: then it asks how it went.
 */
export function letterStepNow(data: Data, today: DateKey): LetterStepNow | null {
  const letter = openLetter(data);
  if (!letter || letterToAskAbout(data, today)) return null;
  const steps = letterSteps(letter);
  const done = letterStepsDone(letter);
  const step = steps.find((s) => !done.includes(s));
  return step ? { step, at: steps.indexOf(step) + 1, of: steps.length } : null;
}

export function doLetterStep(data: Data, step: LetterStepId, now: Ms): Change[] {
  const open = openLetter(data);
  if (!open || letterStepsDone(open).includes(step)) return [];
  const letter = { ...open, done: [...open.done, { step, doneAt: now }] };
  return save(data, [...others(data), letter], {}, now);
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
