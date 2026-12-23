import { checkInWords } from "@clearing/content/check-in";
import { checkInsOf, journalDateFor, saveCheckIn } from "@clearing/core";
import type { CheckInAnswer, DateKey } from "@clearing/core";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { AppState, StyleSheet, View } from "react-native";
import { Button, ChoiceList, Field, Flow, HelpLink, T } from "@/components";
import { Spot } from "@/components/art";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { space } from "@/theme";
import { complete, createKeeper, dropAnswers, keptAnswers, NO_ANSWERS, STEPS } from "./answers";
import type { CheckInDraft, CheckInStep } from "./answers";
import { WhatItSays } from "./what-it-says";

const ANSWERS: CheckInAnswer[] = [0, 1, 2, 3, 4];
/** The questions that ask about distress. Help is offered right there. */
const HEAVY: CheckInStep[] = ["distress", "life"];

/** One question at a time. Each answer is kept as it is given, so stopping loses nothing. */
export function CheckInFlow({
  start,
  today,
  onPast,
}: {
  /** The answers to begin from: none, or today's if they are changing them. */
  start: CheckInDraft;
  today: DateKey;
  onPast: () => void;
}) {
  const data = useData();
  const router = useRouter();
  const [draft, setDraft] = useState(start);
  const [at, setAt] = useState<"intro" | "resume" | "questions" | "saved">(() =>
    keptAnswers(store.getData()) ? "resume" : complete(start.answers) ? "questions" : "intro",
  );
  const [keeper] = useState(createKeeper);
  useEffect(() => {
    // Leaving the app can be the last thing it hears.
    const sub = AppState.addEventListener("change", keeper.flush);
    return () => {
      sub.remove();
      keeper.flush();
    };
  }, [keeper]);

  const close = () => {
    keeper.flush();
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };
  const change = (next: CheckInDraft, typing?: boolean) => {
    setDraft(next);
    keeper.keep(next, typing);
  };
  const begin = (from: CheckInDraft) => {
    setDraft(from);
    setAt("questions");
  };

  if (at === "intro") {
    const { title, body, privacy, stop, button } = checkInWords.intro;
    return (
      <Flow
        step="intro"
        progress={0}
        onClose={close}
        title={title}
        footer={<Button label={button} onPress={() => begin(start)} />}
      >
        <T>{body}</T>
        <T>{stop}</T>
        <T tone="inkSoft">{privacy}</T>
        <View style={styles.art}>
          <Spot name="calendar" size={128} />
        </View>
        {checkInsOf(data).length > 0 && (
          <Button kind="quiet" icon="calendar" label={checkInWords.trend.title} onPress={onPast} />
        )}
      </Flow>
    );
  }

  const kept = keptAnswers(data);
  if (at === "resume" && kept) {
    const { title, body, carryOn, startOver } = checkInWords.resume;
    const startedOn = journalDateFor(data.drafts.checkIn!.createdAt);
    return (
      <Flow
        step="resume"
        progress={0}
        onClose={close}
        title={title(startedOn, today)}
        footer={
          <>
            <Button label={carryOn} onPress={() => begin(kept)} />
            <Button
              kind="secondary"
              label={startOver}
              onPress={() => {
                void commit(dropAnswers(store.getData()));
                begin(NO_ANSWERS);
              }}
            />
          </>
        }
      >
        <T>{body}</T>
      </Flow>
    );
  }

  if (at === "saved")
    return (
      <Flow
        step="saved"
        progress={1}
        title={checkInWords.saved.title}
        footer={<Button label={checkInWords.saved.button} onPress={close} />}
      >
        <WhatItSays data={data} today={today} onPast={onPast} />
      </Flow>
    );

  const { step, answers, note } = draft;
  const index = STEPS.indexOf(step);
  const go = (to: number) => change({ ...draft, step: STEPS[to]! });
  const place = {
    step,
    progress: (index + 1) / (STEPS.length + 1),
    onBack: index > 0 ? () => go(index - 1) : undefined,
    onClose: close,
  };

  if (step === "note") {
    const { title, label, help, button } = checkInWords.note;
    const save = () => {
      if (!complete(answers)) return;
      keeper.cancel();
      const before = store.getData();
      void commit([...saveCheckIn(before, { answers, note }, now()), ...dropAnswers(before)]);
      setAt("saved");
    };
    return (
      <Flow {...place} title={title} footer={<Button label={button} onPress={save} />}>
        <Field
          label={label}
          help={help}
          multiline
          value={note}
          onChangeText={(text) => change({ ...draft, note: text }, true)}
        />
      </Flow>
    );
  }

  const { question, answers: sentences } = checkInWords.questions[step];
  return (
    <Flow
      {...place}
      title={question}
      footer={
        <Button
          label={checkInWords.next}
          disabled={answers[step] === undefined}
          onPress={() => go(index + 1)}
        />
      }
    >
      <ChoiceList
        label={question}
        options={ANSWERS.map((value) => ({ value, label: sentences[value] }))}
        value={answers[step] ?? null}
        onChange={(value) => change({ ...draft, answers: { ...answers, [step]: value } })}
      />
      {HEAVY.includes(step) && <HelpLink />}
    </Flow>
  );
}

const styles = StyleSheet.create({
  art: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: space.l },
});
