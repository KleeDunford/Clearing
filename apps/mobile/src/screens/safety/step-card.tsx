import { safetyWords } from "@clearing/content/safety";
import {
  answerSafety,
  doSafetyStep,
  journalDateFor,
  notFixedYet,
  safetyNotToday,
  safetyOf,
  undoSafetyStep,
} from "@clearing/core";
import type { Change, Data, Ms, SafetyAnswer, SafetyItem } from "@clearing/core";
import { useState } from "react";
import type { RefObject } from "react";
import { StyleSheet, View } from "react-native";
import type { TextInstance } from "react-native";
import { Button, Card, Line, Lines, moveFocus, say, T } from "@/components";
import { useChanged } from "@/components/steady";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { tap } from "@/services/haptics";
import { gap, space, useDrawing } from "@/theme";
import { useDay } from "../rooms/dates";
import { useLeave } from "../rooms/leave";
import { Done } from "../rooms/steps";
import { SafetyArt } from "./drawings";
import { inTwo, stepNow } from "./step-now";

const words = safetyWords.item;

/** Works one rule out on what is stored now, and saves it. */
export const save = (rule: (data: Data, at: Ms) => Change[]) => {
  void commit(rule(store.getData(), now()));
};

interface Props {
  item: SafetyItem;
  /** The heading of the card. Focus goes there when something else has taken its place. */
  heading: RefObject<TextInstance | null>;
}

/**
 * The step they are on, and nothing else to decide. When it is done the next one takes its place.
 * After the last one the question decides, and only their yes does.
 */
export function StepCard({ item, heading, onStuck }: Props & { onStuck: () => void }) {
  const leave = useLeave("/safety");
  const { fixes, question } = safetyWords.items[item];
  const step = stepNow(useData(), item);
  /** The one they have this minute said is done, to take back a tap by accident. */
  const [did, setDid] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  // The next one is under the same button. A double tap must not finish both.
  useChanged(step?.text ?? asking);

  const done = (text: string) => {
    tap("done");
    save((d, at) => doSafetyStep(d, item, text, at));
    const next = stepNow(store.getData(), item);
    say(next ? words.next(next.at, next.of) : words.stepsDone);
    setDid(text);
    moveFocus(heading);
  };
  const again = (text: string) => {
    save((d, at) => undoSafetyStep(d, item, text, at));
    setDid(null);
    setAsking(false);
    moveFocus(heading);
  };
  const undo = did ? (
    <Button
      kind="quiet"
      label={words.undoStep(fixes.indexOf(did) + 1)}
      onPress={() => again(did)}
    />
  ) : null;

  if (step) {
    const [what, how] = inTwo(step.text);
    return (
      <Card>
        <Top item={item} label={words.step(step.at, step.of)} />
        <T ref={heading} as="heading">
          {what}
        </T>
        {how ? <T>{how}</T> : null}
        <View style={styles.buttons}>
          <Button label={words.didIt} onPress={() => done(step.text)} />
          <Button
            kind="quiet"
            label={words.notToday}
            onPress={() => {
              save(safetyNotToday);
              leave();
            }}
          />
          {undo}
        </View>
      </Card>
    );
  }
  if (asking)
    return (
      <Card>
        <T ref={heading} as="heading">
          {words.which}
        </T>
        <Lines label={words.which}>
          {fixes.map((fix) => (
            <Line key={fix} quiet title={inTwo(fix)[0]} onPress={() => again(fix)} />
          ))}
        </Lines>
      </Card>
    );
  return (
    <Card>
      <Top item={item} label={words.stepsDone} />
      <T ref={heading} as="heading">
        {question}
      </T>
      <View style={styles.buttons}>
        <Button label={safetyWords.answers.ok} onPress={() => markFixed(item, heading)} />
        <Button
          kind="secondary"
          label={words.notQuite}
          onPress={() => {
            setAsking(true);
            onStuck();
            moveFocus(heading);
          }}
        />
        {undo}
      </View>
    </Card>
  );
}

/** For something they aren't sure about, or haven't been asked: its question, right here. */
export function AskCard({ item, heading, asked }: Props & { asked: boolean }) {
  const { question, help, none } = safetyWords.items[item];
  const { ok, problem, unsure } = safetyWords.answers;
  const answer = (said: SafetyAnswer) => () => {
    save((d, at) => answerSafety(d, item, said, at));
    moveFocus(heading);
  };
  return (
    <Card>
      <T ref={heading} as="heading">
        {question}
      </T>
      {help ? <T>{help}</T> : null}
      <View style={styles.buttons}>
        <Button kind="secondary" label={ok} onPress={answer("ok")} />
        <Button kind="secondary" label={problem} onPress={answer("problem")} />
        {asked ? null : <Button kind="quiet" label={unsure} onPress={answer("unsure")} />}
        {none ? <Button kind="quiet" label={none} onPress={answer("na")} /> : null}
      </View>
    </Card>
  );
}

export function FixedCard({ item, heading }: Props) {
  const leave = useLeave("/safety");
  const day = useDay();
  const fixedAt = safetyOf(useData()).fixedAt[item];
  return (
    <Card>
      <Done title={words.fixedNote} heading={heading}>
        {fixedAt ? day(journalDateFor(fixedAt)) : null}
      </Done>
      {safetyWords.items[item].keep?.map((line) => (
        <T key={line}>{line}</T>
      ))}
      <View style={styles.buttons}>
        <Button label={words.back} onPress={leave} />
        <Button
          kind="quiet"
          label={words.undo}
          onPress={() => {
            save((d, at) => notFixedYet(d, item, at));
            moveFocus(heading);
          }}
        />
      </View>
    </Card>
  );
}

function Top({ item, label }: { item: SafetyItem; label: string }) {
  const { card } = useDrawing();
  return (
    <View style={styles.top}>
      <T as="label" tone="inkSoft" style={styles.label}>
        {label}
      </T>
      <SafetyArt item={item} size={card} trim />
    </View>
  );
}

function markFixed(item: SafetyItem, heading: Props["heading"]) {
  tap("done");
  save((d, at) => answerSafety(d, item, "ok", at));
  moveFocus(heading);
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", gap: space.m },
  label: { flex: 1 },
  buttons: { gap: gap.under, marginTop: space.s },
});
