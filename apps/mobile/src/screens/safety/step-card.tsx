import { safetyAnswers, safetyWords } from "@clearing/content/safety";
import {
  answerSafety,
  journalDateFor,
  notFixedYet,
  safetyNotQuite,
  safetyNotToday,
  safetyOf,
} from "@clearing/core";
import type { Change, Data, Ms, SafetyAnswer, SafetyItem } from "@clearing/core";
import { useState } from "react";
import type { ReactNode, RefObject } from "react";
import { StyleSheet, View } from "react-native";
import type { TextInstance } from "react-native";
import { Button, Card, ChoiceList, moveFocus, say, T } from "@/components";
import { useChanged } from "@/components/steady";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { tap } from "@/services/haptics";
import { gap, space, useDrawing } from "@/theme";
import { useDay } from "../rooms/dates";
import { useLeave } from "../rooms/leave";
import { Done } from "../rooms/steps";
import { SafetyArt } from "./drawings";
import { stepNow } from "./step-now";
import type { StepNow } from "./step-now";

const words = safetyWords.item;
const { did: said } = safetyWords;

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
 * The step they are on, and nothing else to decide. "This is done" says "Good." and the next one
 * takes its place. After the last one there is one question, and only their yes calls it right.
 */
export function StepCard({
  item,
  heading,
  onNotQuite,
  helper,
  after,
}: Props & {
  /** They said it isn't right yet. Its steps have started again. */
  onNotQuite?: () => void;
  /** What helps with this step, over its buttons: for a letter, the page that does it with them. */
  helper?: (step: StepNow) => ReactNode;
  /** In place of the question after the last step. */
  after?: ReactNode;
}) {
  const leave = useLeave("/safety");
  const step = stepNow(useData(), item);
  /** The one they have this minute said is done, here or further down, to take back a slip. */
  const [did, setDid] = useState<StepNow | null>(null);
  const [shown, setShown] = useState(step);
  if (shown?.what !== step?.what) {
    setShown(step);
    setDid(shown && (!step || step.at > shown.at) ? shown : null);
  }
  // The next one is under the same button. A double tap must not finish both.
  useChanged(step?.what ?? said.ask);

  const done = (which: StepNow) => {
    tap("done");
    save(which.done);
    const next = stepNow(store.getData(), item);
    say(next ? `${said.next} ${next.what}` : after ? said.good : said.last);
    moveFocus(heading);
  };
  const undo = did ? (
    <Button
      kind="quiet"
      label={words.undoStep(did.at)}
      onPress={() => {
        save(did.undo);
        moveFocus(heading);
      }}
    />
  ) : null;

  if (step) {
    const help = helper?.(step);
    return (
      <Card>
        <Top item={item} said={did ? said.next : ""} label={words.step(step.at, step.of)} />
        <T ref={heading} as="heading">
          {step.what}
        </T>
        {step.how ? <T>{step.how}</T> : null}
        <View style={styles.buttons}>
          {help}
          <Button
            kind={help ? "secondary" : "primary"}
            label={said.label}
            onPress={() => done(step)}
          />
          <Button
            kind="quiet"
            label={words.notToday}
            onPress={() => {
              save((d, at) => safetyNotToday(d, item, at));
              leave();
            }}
          />
          {undo}
        </View>
      </Card>
    );
  }
  if (after)
    return (
      <Card>
        {after}
        {undo}
      </Card>
    );
  return (
    <Card>
      <Top item={item} label={safetyWords.items[item].name} />
      <T ref={heading} as="heading">
        {did ? said.last : said.ask}
      </T>
      <View style={styles.buttons}>
        <Button
          label={said.yes}
          onPress={() => {
            tap("done");
            save((d, at) => answerSafety(d, item, "ok", at));
            moveFocus(heading);
          }}
        />
        <Button
          kind="secondary"
          label={said.notQuite}
          onPress={() => {
            save((d, at) => safetyNotQuite(d, item, at));
            onNotQuite?.();
            say(said.stays);
            moveFocus(heading);
          }}
        />
        {undo}
      </View>
    </Card>
  );
}

/** For something they aren't sure about, or haven't been asked: its question, right here. */
export function AskCard({ item, heading }: Props) {
  const leave = useLeave("/safety");
  const { question, help } = safetyWords.items[item];
  const [answer, setAnswer] = useState<SafetyAnswer | null>(
    safetyOf(useData()).answers[item] ?? null,
  );
  return (
    <Card>
      <T ref={heading} as="heading">
        {question}
      </T>
      {help ? <T>{help}</T> : null}
      <ChoiceList
        label={question}
        options={safetyAnswers(item)}
        value={answer}
        onChange={setAnswer}
      />
      <Button
        label={safetyWords.save}
        needs={!answer && safetyWords.needsOne}
        onPress={() => {
          if (!answer) return;
          save((d, at) => answerSafety(d, item, answer, at));
          // Its first step takes the place of the question. Anything else is said on the list.
          if (answer === "problem") moveFocus(heading);
          else leave();
        }}
      />
    </Card>
  );
}

export function FixedCard({ item, heading }: Props) {
  const leave = useLeave("/safety");
  const day = useDay();
  const fixedAt = safetyOf(useData()).fixedAt[item];
  const { right, keep } = safetyWords.items[item];
  return (
    <Card>
      <Done title={right} heading={heading}>
        {fixedAt ? day(journalDateFor(fixedAt)) : null}
      </Done>
      <T>{words.fixedNote}</T>
      {keep?.map((line) => (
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

/** Its drawing, with the number of the step, and "Good." over that when they have done one. */
function Top({ item, label, said: good }: { item: SafetyItem; label: string; said?: string }) {
  const { card } = useDrawing();
  return (
    <View style={styles.top}>
      <View style={styles.label}>
        {good ? <T as="strong">{good}</T> : null}
        <T as="label" tone="inkSoft">
          {label}
        </T>
      </View>
      <SafetyArt item={item} size={card} trim />
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", gap: space.m },
  label: { flex: 1, gap: 2 },
  buttons: { gap: gap.under, marginTop: space.s },
});
