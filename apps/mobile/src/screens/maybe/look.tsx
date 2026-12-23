import { addDays, applyChanges, maybeRevisitDate, put, revisitMaybeBox } from "@clearing/core";
import type { DateKey, MaybeAnswer, MaybeBox } from "@clearing/core";
import { maybeFinish, maybeWords, neededLabels, nextLabels } from "@clearing/content/maybe";
import { flowWords, toOptions } from "@clearing/content/pause";
import { useState } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Button, ChoiceList, Field, Flow, T } from "@/components";
import { Spot } from "@/components/art";
import { Enter, Settle } from "@/components/motion";
import { Steady } from "@/components/steady";
import { commit, store, useToday } from "@/data";
import { now } from "@/services/clock";
import { space } from "@/theme";
import { BoxLabel } from "./box-fields";
import { DateChoice } from "./date-choice";

const words = maybeWords.revisit;
type Step = "needed" | "next" | "finish";

/**
 * The day a box comes up. First what they already know without opening it, then what happens to it.
 * Nothing is saved before the end, and leaving earlier leaves the box as it was. From the end they
 * can go back and answer differently: the new answer replaces the old one.
 */
export function Look({
  box,
  onChange,
  onBack,
  onLeave,
}: {
  box: MaybeBox;
  onChange: () => void;
  /** To the box's own page, when they came from there. */
  onBack: () => void;
  onLeave: () => void;
}) {
  const today = useToday();
  const [unanswered] = useState(box);
  const [step, setStep] = useState<Step>("needed");
  const [asked, setAsked] = useState(false);
  const [needed, setNeeded] = useState<"no" | "yes" | null>(null);
  const [next, setNext] = useState<MaybeAnswer["next"] | null>(null);
  const [until, setUntil] = useState<DateKey>(maybeRevisitDate(today));
  const [note, setNote] = useState(box.note);

  const go = (to: Step) => {
    setAsked(false);
    setStep(to);
  };
  const save = () => {
    if (!needed || !next) return setAsked(true);
    const answer = { needed: needed === "yes", next, revisitOn: until, note };
    const before = applyChanges(store.getData(), [put("maybeBoxes", unanswered)]);
    void commit(revisitMaybeBox(before, box.id, answer, now()));
    go("finish");
  };
  const page = (flow: ReactNode) => <Steady on={step}>{flow}</Steady>;
  const ask = (answer: unknown) =>
    asked && !answer ? (
      <T center accessibilityLiveRegion="polite">
        {words.missing}
      </T>
    ) : null;

  if (step === "needed")
    return page(
      <Flow
        step={step}
        progress={0}
        onBack={onBack}
        action={{ icon: "edit-2", label: maybeWords.change, onPress: onChange }}
        above={
          <View style={styles.label}>
            <BoxLabel small label={box.label} revisitOn={unanswered.revisitOn} />
            {box.where ? (
              <T tone="inkSoft" center>
                {words.where(box.where)}
              </T>
            ) : null}
          </View>
        }
        title={words.neededLabel}
        help={words.neededHelp}
        footer={
          <>
            {ask(needed)}
            <Button label={flowWords.next} onPress={() => (needed ? go("next") : setAsked(true))} />
            <Button kind="quiet" label={words.notNow} onPress={onBack} />
          </>
        }
      >
        <ChoiceList
          label={words.neededLabel}
          options={toOptions(neededLabels)}
          value={needed}
          onChange={setNeeded}
        />
      </Flow>,
    );

  if (step === "next")
    return page(
      <Flow
        step={step}
        progress={0.5}
        onBack={() => go("needed")}
        onClose={onLeave}
        title={words.nextLabel}
        footer={
          <>
            {ask(next)}
            <Button label={words.save} onPress={save} />
          </>
        }
      >
        <ChoiceList
          label={words.nextLabel}
          options={toOptions(nextLabels(needed === "yes"))}
          value={next}
          onChange={setNext}
        />
        {next === "waitMore" ? (
          <Enter style={styles.date}>
            <T as="label">{words.dateLabel}</T>
            <DateChoice
              label={words.dateLabel}
              choices={[{ value: maybeRevisitDate(today), label: maybeWords.form.month }]}
              ownLabel={maybeWords.form.ownDate}
              min={addDays(today, 1)}
              value={until}
              onChange={setUntil}
            />
          </Enter>
        ) : null}
        <Field label={words.noteLabel} value={note} onChangeText={setNote} multiline />
      </Flow>,
    );

  const { title, body } = maybeFinish(box);
  return page(
    <Flow
      step={step}
      progress={1}
      onBack={() => go("next")}
      onClose={onLeave}
      above={
        <Settle>
          <Spot name="box" size={140} />
        </Settle>
      }
      title={title}
      footer={<Button label={maybeWords.done} onPress={onLeave} />}
    >
      <T>{body}</T>
    </Flow>,
  );
}

const styles = StyleSheet.create({
  label: { gap: space.m, paddingBottom: space.s },
  date: { gap: space.m },
});
