import { reflect } from "@clearing/content/reflect";
import { formatDate, isQuiet, lineInTurn } from "@clearing/core";
import type { DateKey, ReflectStep } from "@clearing/core";
import { useState } from "react";
import type { ComponentType } from "react";
import { Button, Flow, Sheet, T } from "@/components";
import type { FlowProps } from "@/components";
import { useData } from "@/data";
import { Ending } from "./ending";
import { CameInStep } from "./steps/came-in";
import { DayStep } from "./steps/day";
import { FeltStep } from "./steps/felt";
import { ThoughtStep, useQuestion } from "./steps/thought";
import { WentOutStep } from "./steps/went-out";
import { useLookBack } from "./use-look-back";
import type { LookBack } from "./use-look-back";
import { useWhen } from "./when";
import type { When } from "./when";

const { nav } = reflect;
const STEPS: Record<ReflectStep, ComponentType<LookBack>> = {
  cameIn: CameInStep,
  wentOut: WentOutStep,
  day: DayStep,
  felt: FeltStep,
  thought: ThoughtStep,
};

/** Writes one day's look-back, or changes it, from the first question to the end of the evening. */
export function WriteLookBack({
  date,
  onLeave,
  onDone,
}: {
  date: DateKey;
  /** Closed part of the way. */
  onLeave: () => void;
  /** Read to the end. */
  onDone: () => void;
}) {
  const book = useLookBack(date);
  const { step } = book;
  const data = useData();
  const when = useWhen(date);
  const question = useQuestion(book.draft);
  const [leaving, setLeaving] = useState(false);
  const stay = () => setLeaving(false);

  const page = (): Omit<FlowProps, "step" | "progress"> => {
    if (step === "done")
      return {
        title: reflect.closing.title,
        help: lineInTurn(data, book.draft, reflect.closing.lines) || undefined,
        bar: false,
        onClose: onDone,
        next: { label: reflect.closing.done, onPress: onDone },
        children: <Ending date={date} before={book.before} onDone={onDone} />,
      };
    const Step = STEPS[step];
    return {
      ...headOf(book, when, question),
      ...buttonsOf(book),
      onBack: book.back,
      // After the one tap everything on the page is saved as it is written.
      onClose: () => (book.changed && !book.quiet ? setLeaving(true) : onLeave()),
      children: <Step {...book} />,
    };
  };

  return (
    <>
      <Flow step={step} progress={book.progress} testID="look-back" {...page()} />
      <Sheet
        open={leaving}
        onClose={stay}
        title={nav.leave.title}
        buttons={
          <>
            <Button
              label={nav.leave.save}
              onPress={() => {
                stay();
                book.finish();
              }}
            />
            <Button
              label={nav.leave.later}
              kind="secondary"
              onPress={() => {
                stay();
                onLeave();
              }}
            />
            <Button
              label={nav.leave.discard}
              kind="danger"
              onPress={() => {
                stay();
                book.discard();
                onLeave();
              }}
            />
          </>
        }
      >
        <T>{nav.leave.body(when)}</T>
      </Sheet>
    </>
  );
}

/** The question of a step, with a line over it where that says which day or what it is for. */
function headOf(
  { step, draft, quiet }: LookBack,
  when: When,
  question: string,
): Pick<FlowProps, "over" | "title" | "help"> {
  switch (step) {
    case "cameIn": {
      const { title, body } = reflect.cameIn;
      return { over: formatDate(draft.id), title: title(when), help: body };
    }
    case "wentOut":
      return { title: reflect.wentOut.title(when) };
    case "day": {
      const { title, body, saved, quietBody } = reflect.day;
      return { title: title(when), ...(quiet ? { over: saved, help: quietBody } : { help: body }) };
    }
    case "felt":
      return { title: reflect.felt.title(when), help: reflect.felt.body };
    case "thought":
      return { over: reflect.thought.over, title: question };
    case "done":
      return { title: reflect.closing.title };
  }
}

/** What to press. Where there is something to say yes or no to, the buttons are the answer. */
function buttonsOf(book: LookBack): Pick<FlowProps, "next" | "footer" | "skip"> {
  const { step, draft, next } = book;
  if (step === "cameIn" && isQuiet(draft))
    return {
      next: { label: reflect.cameIn.quiet, onPress: book.saveQuiet },
      footer: <Button label={reflect.cameIn.onlyOut} kind="secondary" onPress={next} />,
    };
  if (step === "day" && book.quiet)
    return {
      next: { label: reflect.day.done, onPress: book.finish },
      skip: { label: reflect.day.more, onPress: book.writeMore },
    };
  const saveNow = { label: nav.saveNow, onPress: book.finish };
  if (book.last) return { next: saveNow };
  const nothing =
    step === "cameIn" && !draft.cameIn.length
      ? reflect.cameIn.nothing
      : step === "wentOut" && !draft.wentOut.length
        ? reflect.wentOut.nothing
        : undefined;
  return { next: { label: nothing, onPress: next }, skip: saveNow };
}
