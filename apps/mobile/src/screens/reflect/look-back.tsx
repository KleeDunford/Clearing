import { reflect } from "@clearing/content/reflect";
import { formatDate, isQuiet } from "@clearing/core";
import type { DateKey, ReflectStep } from "@clearing/core";
import { useState } from "react";
import type { ComponentType } from "react";
import { StyleSheet } from "react-native";
import { Button, Flow, Sheet, T } from "@/components";
import { useData } from "@/data";
import { space } from "@/theme";
import { broughtBy, Ending, Goodnight } from "./ending";
import { CameInStep } from "./steps/came-in";
import { DayStep } from "./steps/day";
import { FeltStep } from "./steps/felt";
import { ThoughtStep } from "./steps/thought";
import { WentOutStep } from "./steps/went-out";
import { useSteady } from "./steady";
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
  const steady = useSteady();
  /** A button that moves on, back or out. The tap after it doesn't count. */
  const go: Go = (move) => () => steady(move);

  const stay = () => setLeaving(false);

  const page = () => {
    if (step === "done") {
      const visit = broughtBy(book.before, data, date);
      return {
        title: reflect.closing.title,
        onClose: go(onDone),
        footer: <Goodnight visit={visit} onDone={onDone} go={go} />,
        children: <Ending draft={book.draft} before={book.before} visit={visit} />,
      };
    }
    const Step = STEPS[step];
    const { title, body } = reflect[step];
    return {
      above: step === "cameIn" && (
        <T as="small" tone="inkSoft" style={styles.date}>
          {formatDate(date)}
        </T>
      ),
      title: typeof title === "string" ? title : title(when),
      help: step === "day" && book.quiet ? reflect.day.quietBody : body,
      onBack: book.back && go(book.back),
      onClose: go(() => (book.changed ? setLeaving(true) : onLeave())),
      footer: <Onward book={book} go={go} />,
      children: <Step {...book} />,
    };
  };

  return (
    <>
      <Flow step={step} progress={book.progress} testID="look-back" {...page()} />
      <Sheet open={leaving} onClose={go(stay)} title={nav.leave.title} closeButton={false}>
        <T>{nav.leave.body}</T>
        <Button
          label={nav.leave.save}
          onPress={go(() => {
            stay();
            book.finish();
          })}
        />
        <Button label={nav.leave.stay} kind="secondary" onPress={go(stay)} />
        <Button
          label={nav.leave.leave}
          kind="quiet"
          onPress={go(() => {
            stay();
            book.discard();
            onLeave();
          })}
        />
      </Sheet>
    </>
  );
}

export type Go = (move: () => void) => () => void;

/** The buttons at the bottom. Where there is something to say yes or no to, they are the answer. */
function Onward({ book, go }: { book: LookBack; go: Go }) {
  const { step, draft } = book;
  const next = go(book.next);
  if (step === "cameIn" && isQuiet(draft))
    return (
      <>
        <Button label={reflect.cameIn.quiet} onPress={go(book.saveQuiet)} />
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
        {!book.short && (
          <Button label={reflect.day.more} kind="quiet" onPress={go(book.writeMore)} />
        )}
      </>
    );
  if (step === "day") return <Button label={nav.save} onPress={go(book.finish)} />;
  const nothing =
    step === "cameIn" && !draft.cameIn.length
      ? reflect.cameIn.nothing
      : step === "wentOut" && !draft.wentOut.length
        ? reflect.wentOut.nothing
        : null;
  return (
    <>
      <Button label={nothing ?? nav.continue} onPress={next} />
      <Button label={nav.saveNow} kind="quiet" onPress={go(book.finish)} />
    </>
  );
}

const styles = StyleSheet.create({
  /** Close to the title it belongs to. */
  date: { marginBottom: -space.m },
});
