import { letterWords, safetyWords } from "@clearing/content/safety";
import {
  doLetterStep,
  doSafetyStep,
  journalDateFor,
  letterStepNow,
  letterSteps,
  letterStepsDone,
  openLetter,
  safetyStepNow,
  safetyStepsLeft,
  toldAnotherDay,
  undoLetterStep,
  undoSafetyStep,
} from "@clearing/core";
import type { Change, Data, LetterStepId, Ms, SafetyItem } from "@clearing/core";
import { now } from "@/services/clock";

type Rule = (data: Data, at: Ms) => Change[];

/** One small step, for the list, for its own page and for Today: the same words, done the same way. */
export interface StepNow {
  /** The thing to do, and what helps with it. */
  what: string;
  how: string;
  /** "Step 2 of 5". */
  at: number;
  of: number;
  /** What comes after it. Null for the last. */
  next: string | null;
  /** For a letter: which step it is, and the page that does it with them. */
  letter?: LetterStepId;
  button?: string;
  link?: string;
  done: Rule;
  undo: Rule;
}

/** The step they are on for something on the list. Null after the last, and for a letter nobody has told more about. */
export function stepNow(data: Data, item: SafetyItem): StepNow | null {
  if (item === "housing") return letterNow(data);
  const { fixes } = safetyWords.items[item];
  const step = safetyStepNow(data, item, fixes);
  if (!step) return null;
  const [what, how] = inTwo(step.text);
  const after = safetyStepsLeft(data, item, fixes)[1];
  return {
    what,
    how,
    at: step.at,
    of: step.of,
    next: after === undefined ? null : inTwo(after)[0],
    done: (d, at) => doSafetyStep(d, item, step.text, at),
    undo: (d, at) => undoSafetyStep(d, item, step.text, at),
  };
}

function letterNow(data: Data): StepNow | null {
  const letter = openLetter(data);
  const step = letterStepNow(data, journalDateFor(now()));
  if (!letter || !step) return null;
  const words = letterWords.steps(letter, toldAnotherDay(letter));
  const { do: what, how, button, link } = words[step.step];
  const did = letterStepsDone(letter);
  const after = letterSteps(letter).find((s) => s !== step.step && !did.includes(s));
  return {
    what,
    how,
    at: step.at,
    of: step.of,
    next: after ? words[after].do : null,
    letter: step.step,
    button,
    link,
    done: (d, at) => doLetterStep(d, step.step, at),
    undo: (d, at) => undoLetterStep(d, step.step, at),
  };
}

/** What to do, and what helps with it: the first sentence of a step, and the rest. */
export function inTwo(step: string): [string, string] {
  const end = step.indexOf(". ") + 1;
  return end ? [step.slice(0, end), step.slice(end + 1)] : [step, ""];
}
