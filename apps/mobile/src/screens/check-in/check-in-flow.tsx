import { checkInWords } from "@clearing/content/check-in";
import { checkInChanges, checkInsOf, journalDateFor, saveCheckIn } from "@clearing/core";
import type { CheckInAnswer, DateKey } from "@clearing/core";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { Button, ChoiceList, Field, Flow, HelpLink, T } from "@/components";
import { Spot } from "@/components/art";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { dayName } from "../patterns/dates";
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
        help={body}
        above={<Spot name="calendar" size={128} trim />}
        next={{ label: button, onPress: () => begin(start) }}
      >
        <T>{stop}</T>
        <T as="small" tone="inkSoft">
          {privacy}
        </T>
        {checkInsOf(data).length > 0 && (
          <Button kind="quiet" icon="calendar" label={checkInWords.saved.seeAll} onPress={onPast} />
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
        help={body}
        next={{ label: carryOn, onPress: () => begin(kept) }}
        skip={{
          label: startOver,
          onPress: () => {
            void commit(dropAnswers(store.getData()));
            begin(NO_ANSWERS);
          },
        }}
      />
    );
  }

  if (at === "saved") {
    const { title, button } = checkInWords.saved;
    const changed = checkInChanges(data);
    const since = changed ? dayName(changed.since, today) : "";
    return (
      <Flow
        step="saved"
        progress={1}
        over={changed ? title : undefined}
        title={changed ? checkInWords.changed.title(since) : title}
        next={{ label: button, onPress: close }}
      >
        <WhatItSays data={data} changed={changed} since={since} onPast={onPast} />
      </Flow>
    );
  }

  const { step, answers, note } = draft;
  const index = STEPS.indexOf(step);
  const go = (to: number) => change({ ...draft, step: STEPS[to]! });
  const place = {
    step,
    progress: { at: index + 1, of: STEPS.length },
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
      <Flow {...place} title={title} next={{ label: button, onPress: save }}>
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
      next={{
        onPress: () => go(index + 1),
        needs: answers[step] === undefined && checkInWords.needs,
      }}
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
