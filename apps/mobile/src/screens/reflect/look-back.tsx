import { reflect } from "@clearing/content/reflect";
import { formatDate, isQuiet } from "@clearing/core";
import type { DateKey, ReflectStep } from "@clearing/core";
import { useState } from "react";
import type { ComponentType } from "react";
import { Button, Flow, Sheet, T } from "@/components";
import type { FlowProps } from "@/components";
import { useData } from "@/data";
import { broughtBy, Ending, Goodnight } from "./ending";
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
    if (step === "done") {
      const visit = broughtBy(book.before, data, date);
      return {
        title: reflect.closing.title,
        onClose: onDone,
        footer: <Goodnight visit={visit} onDone={onDone} />,
        children: <Ending draft={book.draft} before={book.before} visit={visit} />,
      };
    }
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
  if (step === "thought") return { over: reflect.thought.over, title: question };
  if (step === "day" && quiet)
    return { over: reflect.day.saved, title: reflect.day.title(when), help: reflect.day.quietBody };
  if (step === "done") return { title: reflect.closing.title };
  const { title, body } = reflect[step];
  return {
    over: step === "cameIn" ? formatDate(draft.id) : undefined,
    title: title(when),
    help: body,
  };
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
      next: { onPress: book.finish },
      skip: { label: reflect.day.more, onPress: book.writeMore },
    };
  if (book.last) return { next: { label: nav.save, onPress: book.finish } };
  const nothing =
    step === "cameIn" && !draft.cameIn.length
      ? reflect.cameIn.nothing
      : step === "wentOut" && !draft.wentOut.length
        ? reflect.wentOut.nothing
        : undefined;
  // Things the app wrote on the next page are seen before they are saved.
  const unseen = step === "cameIn" && !book.seen.includes("wentOut") && draft.wentOut.length > 0;
  return {
    next: { label: nothing, onPress: next },
    skip: unseen ? undefined : { label: nav.saveNow, onPress: book.finish },
  };
}
