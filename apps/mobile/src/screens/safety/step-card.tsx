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
import { Button, Card, ChoiceList, moveFocus, say, T, useInSight } from "@/components";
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
  /** Only a press on the card itself brings it back into sight, never a tick in the list below. */
  const [presses, setPresses] = useState(0);
  if (shown?.what !== step?.what) {
    setShown(step);
    setDid(shown && (!step || step.at > shown.at) ? shown : null);
  }
  // The next one is under the same button. A double tap must not finish both.
  useChanged(step?.what ?? said.ask);

  const press = (rule: (data: Data, at: Ms) => Change[]) => {
    save(rule);
    setPresses((n) => n + 1);
  };
  const done = (which: StepNow) => {
    tap("done");
    press(which.done);
    const next = stepNow(store.getData(), item);
    say(next ? `${said.next} ${next.what}` : after ? said.good : said.last);
    moveFocus(heading);
  };
  const undo = did ? (
    <Button
      kind="quiet"
      label={words.undoStep(did.at)}
      onPress={() => {
        press(did.undo);
        moveFocus(heading);
      }}
    />
  ) : null;

  if (step) {
    const help = helper?.(step);
    return (
      <Frame presses={presses}>
        <Top item={item}>
          {did ? <T as="strong">{said.next}</T> : null}
          <T as="label" tone="inkSoft">
            {words.step(step.at, step.of)}
          </T>
        </Top>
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
      </Frame>
    );
  }
  if (after)
    return (
      <Frame presses={presses}>
        {after}
        {undo}
      </Frame>
    );
  return (
    <Frame presses={presses}>
      <Top item={item}>
        <T ref={heading} as="heading">
          {did ? said.last : said.ask}
        </T>
      </Top>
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
            press((d, at) => safetyNotQuite(d, item, at));
            onNotQuite?.();
            say(said.stays);
            moveFocus(heading);
          }}
        />
        {undo}
      </View>
    </Frame>
  );
}

/**
 * For something they aren't sure about, or haven't been asked: its question, right here. Nothing is
 * filled in: they came to look again.
 */
export function AskCard({
  item,
  heading,
  onUnsure,
}: Props & {
  /** They looked, and they still aren't sure. */
  onUnsure: () => void;
}) {
  const leave = useLeave("/safety");
  const { question, help } = safetyWords.items[item];
  const [answer, setAnswer] = useState<SafetyAnswer | null>(null);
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
          if (answer === "unsure") {
            // Asked once a day is enough. It stays on the list.
            save((d, at) => safetyNotToday(d, item, at));
            say(said.stays);
            return onUnsure();
          }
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
    <Frame>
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
    </Frame>
  );
}

/** The card. After a press on it, its first line is in sight. */
function Frame({ presses = 0, children }: { presses?: number; children: ReactNode }) {
  const top = useInSight(presses);
  return (
    <View ref={top}>
      <Card>{children}</Card>
    </View>
  );
}

/** What stands first on the card, with its drawing beside it. */
function Top({ item, children }: { item: SafetyItem; children: ReactNode }) {
  const { card } = useDrawing();
  return (
    <View style={styles.top}>
      <View style={styles.beside}>{children}</View>
      <SafetyArt item={item} size={card} trim />
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", gap: space.m },
  beside: { flex: 1, gap: 2 },
  buttons: { gap: gap.under, marginTop: space.s },
});
