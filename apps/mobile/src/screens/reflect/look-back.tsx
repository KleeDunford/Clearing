import { history } from "@clearing/content/history";
import { reflect } from "@clearing/content/reflect";
import { formatDate, isQuiet, letterChanged, lineInTurn, somethingCameIn } from "@clearing/core";
import type { Data, DateKey, ReflectStep } from "@clearing/core";
import type { ComponentType } from "react";
import { Button, Flow, LeftHere } from "@/components";
import type { FlowProps } from "@/components";
import { useData } from "@/data";
import { Ending } from "./ending";
import { BriefStep } from "./steps/brief";
import { CameInStep, useLeft } from "./steps/came-in";
import { DayStep } from "./steps/day";
import { FamilyStep } from "./steps/family";
import { FeltStep } from "./steps/felt";
import { ThoughtStep } from "./steps/thought";
import { WentOutStep } from "./steps/went-out";
import { useLookBack } from "./use-look-back";
import type { LookBack } from "./use-look-back";
import { useWhen } from "./when";
import type { When } from "./when";

const { nav } = reflect;
const STEPS: Record<ReflectStep, ComponentType<LookBack>> = {
  brief: BriefStep,
  cameIn: CameInStep,
  wentOut: WentOutStep,
  day: DayStep,
  felt: FeltStep,
  thought: ThoughtStep,
  family: FamilyStep,
};

/**
 * Writes one day's look-back, or changes it. What is typed is kept as it is typed, so every way out
 * is a plain way out.
 */
export function WriteLookBack({
  date,
  again,
  onLeave,
  onDone,
}: {
  date: DateKey;
  /** The day was saved before, and is opened to change it: there is no evening to end. */
  again?: boolean;
  /** `undo` is everything as it was before, when they have changed the day. */
  onLeave: (undo: Data | null) => void;
  /** Read to the end. */
  onDone: () => void;
}) {
  const book = useLookBack(date);
  const { step } = book;
  const data = useData();
  const when = useWhen(date);
  const onlyLeft = useLeft(book.draft).some;
  const leave = () => onLeave(again && book.changed ? book.opened : null);

  const page = (): Omit<FlowProps, "step" | "progress"> => {
    if (step === "done")
      return {
        title: reflect.closing.title(formatDate(date)),
        help: lineInTurn(data, book.draft, reflect.closing.lines) || undefined,
        bar: false,
        onClose: onDone,
        next: { label: reflect.closing.done, onPress: onDone },
        children: <Ending date={date} before={book.before} onDone={onDone} />,
      };
    const Step = STEPS[step];
    const finish = again
      ? () => {
          book.save();
          leave();
        }
      : book.finish;
    return {
      ...headOf(book, when, letterChanged(data)),
      ...buttonsOf(book, when, { onlyLeft, cameIn: somethingCameIn(data, book.draft) }, finish),
      bar: !book.onePage,
      onBack: book.back,
      onClose: leave,
      children: (
        <>
          <LeftHere draft={book.left} />
          <Step {...book} />
        </>
      ),
    };
  };

  return <Flow step={step} progress={book.progress} testID="look-back" {...page()} />;
}

/** The question of a step, with a line over it where that says which day or what it is for. */
function headOf(
  { step, draft, quiet, question }: LookBack,
  when: When,
  changed: keyof typeof reflect.letter | null,
): Pick<FlowProps, "over" | "title" | "help"> {
  const date = formatDate(draft.id);
  const letter = changed ? reflect.letter[changed] : undefined;
  switch (step) {
    case "brief":
      return { over: date, title: reflect.brief.title(when), help: letter };
    case "family":
      return { over: date, title: reflect.family.title(when) };
    case "cameIn":
      return { over: date, title: reflect.cameIn.title(when), help: letter };
    case "wentOut":
      return { title: reflect.wentOut.title(when) };
    case "day":
      return { over: quiet ? reflect.day.saved : undefined, title: reflect.day.title(when) };
    case "felt":
      return { title: reflect.felt.title(when), help: reflect.felt.body };
    case "thought":
      return { over: reflect.thought.over, title: question ?? history.day.thought };
    case "done":
      return { title: reflect.closing.title(date) };
  }
}

/** What to press. Where there is something to say yes or no to, the buttons are the answer. */
function buttonsOf(
  book: LookBack,
  when: When,
  { onlyLeft, cameIn }: { onlyLeft: boolean; cameIn: boolean },
  finish: () => void,
): Pick<FlowProps, "next" | "footer" | "skip"> {
  const { step, draft, next, saved } = book;
  // Two answers, and neither is the better one.
  if (step === "cameIn" && isQuiet(draft) && !saved)
    return {
      footer: (
        <>
          <Button
            kind="secondary"
            label={onlyLeft ? reflect.cameIn.quietElse : reflect.cameIn.quiet(when)}
            onPress={book.saveQuiet}
          />
          <Button kind="secondary" label={reflect.cameIn.onlyOut} onPress={next} />
        </>
      ),
    };
  if (step === "day" && book.quiet)
    return {
      next: { label: nav.done, onPress: finish },
      skip: { label: reflect.day.more, onPress: book.writeMore },
    };
  if (book.last) return { next: { label: saved ? nav.done : nav.save, onPress: finish } };
  if (step === "brief")
    return {
      next: { label: saved ? nav.done : nav.save, onPress: finish },
      skip: { label: reflect.brief.more(when), onPress: next },
    };
  const nothing =
    step === "cameIn" && !cameIn
      ? reflect.cameIn.nothing
      : step === "wentOut" && !draft.wentOut.length
        ? reflect.wentOut.nothing
        : undefined;
  return {
    next: { label: nothing, onPress: next },
    skip: { label: saved ? nav.done : nav.saveNow, onPress: finish },
  };
}
