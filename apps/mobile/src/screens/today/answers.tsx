import { today as words } from "@clearing/content/today";
import {
  answerLetGo,
  answerSafety,
  closeLater,
  dropOnramp,
  leaveSafetyToday,
  markSafetyStep,
  safetyOf,
  sayWhereItIs,
  undoLetGo,
  unsayWhereItIs,
  patchMain,
  profileOf,
} from "@clearing/core";
import type { Change, Data, Ms, TodayAction } from "@clearing/core";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, T } from "@/components";
import { useChanged } from "@/components/steady";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { space } from "@/theme";
import { stepFor } from "./words";

/** The white card, the rows under it, or the last list. What is said back appears in the same spot. */
type Place = "main" | "rows" | "rest";
type Rule = (data: Data, now: Ms) => Change[];
export interface Answer {
  label: string;
  /** Said once in place of the question, with a way back. */
  said: string;
  rule: Rule;
  undo: Rule;
}

/** What is asked and answered on Today itself. The last answer can be taken back. */
export function useAnswers() {
  const [last, setLast] = useState<(Answer & { place: Place }) | null>(null);
  // The next question comes up under the same finger.
  useChanged(last);
  // Leaving Today is long enough to be sure.
  useFocusEffect(useCallback(() => () => setLast(null), []));
  const answerIn = (place: Place) => (answer: Answer) => {
    void commit(answer.rule(store.getData(), now()));
    setLast({ ...answer, place });
  };
  const undo = () => {
    if (last) void commit(last.undo(store.getData(), now()));
    setLast(null);
  };
  const said = (place: Place) =>
    last?.place === place ? <Said key={last.said} said={last.said} onUndo={undo} /> : null;
  return { answerIn, said };
}
export type OnAnswer = (answer: Answer) => void;

function Said({ said, onUndo }: { said: string; onUndo: () => void }) {
  return (
    <View accessibilityLiveRegion="polite" style={styles.said}>
      <T style={styles.words}>{said}</T>
      <Button kind="quiet" label={words.undo} onPress={onUndo} />
    </View>
  );
}

/* ---------------------------------------------------------------- the questions */

type Of<K extends TodayAction["kind"]> = Extract<TodayAction, { kind: K }>;
export type Asked = Of<"letGo"> | Of<"endedUp"> | Of<"safety">;
export const isAsked = (action: TodayAction): action is Asked =>
  action.kind === "letGo" || action.kind === "endedUp" || action.kind === "safety";

/** Every answer to one of them, in order. None of them is the one to give. */
function answersTo(action: Asked, data: Data): Answer[] {
  switch (action.kind) {
    case "letGo": {
      const { sortId } = action;
      const before = data.sorts[sortId]?.letGoPlan ?? null;
      return (["left", "tomorrow", "kept"] as const).map((answer) => ({
        label: words.letGo[answer],
        said: words.letGo.said[answer],
        rule: (d, at) => answerLetGo(d, sortId, answer, at),
        undo: (d, at) => undoLetGo(d, sortId, before, at),
      }));
    }
    case "endedUp":
      return (["hasPlace", "notYet", "leftAgain", "skipped"] as const).map((answer) => ({
        label: answer === "skipped" ? words.endedUp.skip : words.endedUp.answers[answer],
        said: words.endedUp.said[answer],
        rule: (d, at) => sayWhereItIs(d, action.pauseId, answer, at),
        undo: (d, at) => unsayWhereItIs(d, action.pauseId, at),
      }));
    case "safety": {
      const { item } = action;
      const step = stepFor(data, item);
      const { fixedAt, notToday } = safetyOf(data);
      const did: Answer = step
        ? {
            label: words.safety.did,
            said: words.safety.said.did,
            rule: (d, at) => markSafetyStep(d, item, step, true, at),
            undo: (d, at) => markSafetyStep(d, item, step, false, at),
          }
        : {
            label: words.safety.fixed,
            said: words.safety.said.fixed,
            rule: (d, at) => answerSafety(d, item, "ok", at),
            undo: (d, at) => {
              const { answers } = safetyOf(d);
              return [
                patchMain(d, "safety", { answers: { ...answers, [item]: "problem" }, fixedAt }, at),
              ];
            },
          };
      const later: Answer = {
        label: words.safety.later,
        said: words.safety.said.later,
        rule: leaveSafetyToday,
        undo: (d, at) => [patchMain(d, "safety", { notToday }, at)],
      };
      return [did, later];
    }
  }
}

/** The answers to a question, in place. For something unsafe, there is a page about it as well. */
export function Answers({
  action,
  onAnswer,
  onOpen,
  main,
}: {
  action: Asked;
  onAnswer: OnAnswer;
  onOpen: (route: string) => void;
  /** On the white card, where one button is the main one. "tight": the step itself isn't shown. */
  main?: boolean | "tight";
}) {
  const safety = action.kind === "safety";
  const elsewhere = safety && main === "tight";
  const all = answersTo(action, useData());
  // Nobody can say they did what they haven't read.
  const answers = elsewhere ? all.slice(-1) : all;
  const last = answers.length - 1;
  // Where to put something off, or not to say, is always the last of them and in plain words.
  const kindOf = (i: number) =>
    safety && i === 0 && main && !elsewhere
      ? "primary"
      : i === last && action.kind !== "letGo"
        ? "quiet"
        : "secondary";
  return (
    <View style={styles.answers}>
      {answers.map((answer, i) => (
        <View key={answer.label} style={styles.answers}>
          {safety && i === last && (
            <Button
              label={words.safety.how}
              kind={elsewhere ? "primary" : main ? "secondary" : "quiet"}
              onPress={() => onOpen(action.route)}
            />
          )}
          <Button label={answer.label} kind={kindOf(i)} onPress={() => onAnswer(answer)} />
        </View>
      ))}
    </View>
  );
}

/** "Put this away", for the short questions and the rest of the welcome. */
export function putAway({ which }: Of<"questions">, data: Data): Answer {
  const { answers, asked } = profileOf(data);
  return {
    label: words.putAway(words.questions[which].title),
    said: words.putAwaySaid,
    rule: (d, at) => (which === "setup" ? dropOnramp(d, at) : closeLater(d, which, false, at)),
    undo: (d, at) => [patchMain(d, "profile", which === "setup" ? { answers } : { asked }, at)],
  };
}

const styles = StyleSheet.create({
  answers: { gap: space.s },
  // The button brings enough air of its own.
  said: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: space.s,
    marginVertical: -space.xs,
  },
  // With big words the button goes under them.
  words: { flexGrow: 1, flexShrink: 1, flexBasis: 200 },
});
