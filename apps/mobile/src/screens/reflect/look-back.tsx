import { reflect } from "@clearing/content/reflect";
import { formatDate, isQuiet } from "@clearing/core";
import type { DateKey, ReflectStep } from "@clearing/core";
import { useState } from "react";
import type { ComponentType } from "react";
import { Button, Flow, Sheet, T } from "@/components";
import { useData } from "@/data";
import { broughtBy, Ending, Goodnight } from "./ending";
import { CameInStep } from "./steps/came-in";
import { DayStep } from "./steps/day";
import { FeltStep } from "./steps/felt";
import { ThoughtStep } from "./steps/thought";
import { WentOutStep } from "./steps/went-out";
import { useLookBack } from "./use-look-back";
import type { LookBack } from "./use-look-back";
import { useWhen } from "./when";

const { nav } = reflect;
const STEPS: Record<ReflectStep, ComponentType<LookBack>> = {
  cameIn: CameInStep,
  wentOut: WentOutStep,
  felt: FeltStep,
  thought: ThoughtStep,
  day: DayStep,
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
  const [leaving, setLeaving] = useState(false);

  const page = () => {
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
    const { title, body } = reflect[step];
    return {
      over: step === "cameIn" ? formatDate(date) : undefined,
      title: typeof title === "string" ? title : title(when),
      help: step === "day" && book.quiet ? reflect.day.quietBody : body,
      onBack: book.back,
      onClose: () => (book.changed ? setLeaving(true) : onLeave()),
      footer: <Onward {...book} />,
      children: <Step {...book} />,
    };
  };

  return (
    <>
      <Flow step={step} progress={book.progress} testID="look-back" {...page()} />
      <Sheet
        open={leaving}
        onClose={() => setLeaving(false)}
        title={nav.leave.title}
        closeButton={false}
      >
        <T>{nav.leave.body}</T>
        <Button
          label={nav.leave.save}
          onPress={() => {
            setLeaving(false);
            book.finish();
          }}
        />
        <Button label={nav.leave.stay} kind="secondary" onPress={() => setLeaving(false)} />
        <Button
          label={nav.leave.leave}
          kind="quiet"
          onPress={() => {
            setLeaving(false);
            book.discard();
            onLeave();
          }}
        />
      </Sheet>
    </>
  );
}

/** The buttons at the bottom. Where there is something to say yes or no to, they are the answer. */
function Onward(book: LookBack) {
  const { step, draft, next } = book;
  const stop = <Button label={nav.saveNow} kind="quiet" onPress={book.finish} />;
  if (step === "cameIn" && isQuiet(draft))
    return (
      <>
        <Button label={reflect.cameIn.quiet} onPress={book.saveQuiet} />
        <Button label={reflect.cameIn.onlyOut} kind="secondary" onPress={next} />
      </>
    );
  if (step === "day" && book.quiet)
    return (
      <>
        <Button
          label={draft.dayRating ? nav.continue : nav.skip}
          kind={draft.dayRating ? "primary" : "secondary"}
          onPress={next}
        />
        {!book.short && <Button label={reflect.day.more} kind="quiet" onPress={book.writeMore} />}
      </>
    );
  if (step === "day") return <Button label={nav.save} onPress={book.finish} />;
  const nothing =
    step === "cameIn" && !draft.cameIn.length
      ? reflect.cameIn.nothing
      : step === "wentOut" && !draft.wentOut.length
        ? reflect.wentOut.nothing
        : null;
  return (
    <>
      <Button label={nothing ?? nav.continue} onPress={next} />
      {stop}
    </>
  );
}
