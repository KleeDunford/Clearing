import {
  choiceTitle,
  lengthLabels,
  pauseFinishDone,
  pauseStepWords,
  pauseWords,
  tripWords,
} from "@clearing/content/pause";
import {
  canContinuePause,
  isOnline,
  pauseBack,
  pauseInFull,
  pauseNext,
  pauseProgress,
  pauseStep,
  pauseTalk,
  pauseToChoice,
  pauseVerdict,
  priceUnclear,
} from "@clearing/core";
import type { PauseDraft } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import type { ReactNode } from "react";
import { StyleSheet } from "react-native";
import { Button, Flow, Sheet, T } from "@/components";
import type { FlowProps } from "@/components";
import { commit, store, useData, useToday } from "@/data";
import { tap } from "@/services/haptics";
import { deletePhoto } from "@/services/photos";
import { todayIsOpen, writePause } from "./save";
import { ChoiceStep } from "./steps/choice";
import { FinishStep, finishTitle, useNextThing } from "./steps/finish";
import { ItemStep } from "./steps/item";
import { QuestionStep } from "./steps/question";
import { RideStep } from "./steps/ride";
import { ThoughtsStep } from "./steps/thoughts";
import { TripStep } from "./steps/trip";
import { UrgeAgainStep, UrgeStep } from "./steps/urge";
import { isBlank, useKeptDraft } from "./use-kept-draft";

export interface StepProps {
  draft: PauseDraft;
  set: (patch: Partial<PauseDraft>) => void;
}

/** Every step after the first page: the choice, and all of the longer ways. */
export function PauseFlow({
  draft,
  onDraft,
  earned,
  onEarned,
  onStart,
}: {
  draft: PauseDraft;
  onDraft: (next: PauseDraft | ((draft: PauseDraft) => PauseDraft)) => void;
  /** Null until it is saved. Then what it brought to the clearing. */
  earned: string | null;
  onEarned: (line: string) => void;
  /** Back from the first step of a trip, to the page that opens it. */
  onStart: () => void;
}) {
  const router = useRouter();
  const [data, today] = [useData(), useToday()];
  const [stopping, setStopping] = useState(false);
  /** A photo is on its way in. The buttons onward wait the few seconds it takes. */
  const [adding, setAdding] = useState(false);
  const endDraft = useKeptDraft(draft, earned !== null);
  const nextThing = useNextThing(draft);

  const step = pauseStep(draft);
  const quick = draft.length === "quick";
  const words = pauseStepWords(draft.length);
  const set = (patch: Partial<PauseDraft>) => onDraft((d) => ({ ...d, ...patch }));

  const leave = () => (router.canGoBack() ? router.back() : router.replace("/"));
  const close = () => {
    // They came back from the last screen. What they see is what stays saved.
    if (earned !== null) {
      if (step !== "done" && canContinuePause(draft, today, "choice")) writePause(draft);
      return leave();
    }
    if (isBlank(draft)) leave();
    else setStopping(true);
  };
  const leaveUnsaved = () => {
    void commit(endDraft());
    if (draft.photoId && !store.getData().pauses[draft.id]) deletePhoto(draft.photoId);
    leave();
  };
  const save = () => {
    const line = writePause(draft, [...endDraft(), ...todayIsOpen()]);
    onEarned(earned || line);
    tap("done");
    onDraft(pauseNext(draft));
  };

  const frame = (): { title: string; help?: string; body: ReactNode } => {
    const at = { draft, set };
    switch (step) {
      case "trip":
        return { ...tripWords.trip, body: <TripStep {...at} /> };
      case "item":
        return { ...words.item, body: <ItemStep {...at} onAdding={setAdding} /> };
      case "whereLive":
      case "alreadyHave":
      case "useSoon":
      case "canPay":
      case "getLater":
      case "whichRoom":
      case "helpsGoal":
        return { title: words.questions.ask[step], body: <QuestionStep ask={step} {...at} /> };
      case "urge":
        return { ...words.urge, body: <UrgeStep {...at} /> };
      case "reframes":
        return { title: words.reframes.title, body: <ThoughtsStep {...at} /> };
      case "ride":
        return {
          title: words.ride.title,
          body: <RideStep draft={draft} lines={words.ride.lines} />,
        };
      case "urgeAgain":
        return { title: words.urgeAgain.title, body: <UrgeAgainStep {...at} /> };
      // The quick way's first question. It has a page of its own: start.tsx.
      case "spot":
      case "choice":
        return {
          title:
            draft.length === "trip"
              ? words.choice.title
              : choiceTitle(draft.talk ? null : pauseVerdict(draft), isOnline(data, draft)),
          body: <ChoiceStep {...at} />,
        };
      case "done":
        return {
          title: finishTitle(data, draft, today),
          body: <FinishStep draft={draft} set={set} earned={earned} />,
        };
    }
  };

  /** What moves on from this step. Every question can be left blank, so going on is also skipping. */
  const onward = (): Pick<FlowProps, "next" | "footer"> => {
    if (step === "done")
      return {
        next: { label: pauseFinishDone, onPress: leave },
        footer: nextThing ? (
          <Button
            kind="quiet"
            label={nextThing.label}
            onPress={() => router.replace(nextThing.route)}
          />
        ) : null,
      };
    if (step === "choice") {
      const { missing, missingDate, save: label } = words.choice;
      return {
        next: {
          label,
          onPress: save,
          needs:
            !canContinuePause(draft, today) &&
            (draft.outcome === "waiting" ? missingDate : missing),
        },
      };
    }
    // A price nobody can read is said here, and never thrown away in silence.
    const needs = step === "item" && priceUnclear(draft) && pauseWords.item.priceNeeds;
    return {
      next: {
        label:
          step === "trip" ? tripWords.trip.next : step === "ride" ? words.ride.ready : undefined,
        onPress: () => onDraft(pauseNext(draft)),
        busy: adding,
        needs,
      },
      footer:
        step === "trip" ? null : (
          <Button
            kind="quiet"
            label={words.toChoice}
            disabled={adding}
            needs={needs}
            onPress={() => onDraft(pauseToChoice(draft))}
          />
        ),
    };
  };
  const { title, help, body } = frame();
  /** Under the choice: a closer look, and then the pull itself, whichever way their answers lean. */
  const further = quick
    ? { label: lengthLabels.full.label, then: () => pauseInFull(store.getData(), draft) }
    : draft.length === "full" && !draft.talk
      ? { label: pauseWords.toTalk, then: () => pauseTalk(draft) }
      : null;
  const progress = pauseProgress(draft);

  return (
    <>
      <Flow
        step={step}
        progress={progress ?? 0}
        bar={progress !== null}
        order={draft.trail.length}
        onBack={
          draft.trail.length > 1 || draft.length === "full"
            ? () => onDraft(pauseBack(draft))
            : onStart
        }
        onClose={quick ? undefined : close}
        title={title}
        help={help}
        {...onward()}
      >
        {body}
        {further && step === "choice" ? (
          <Button
            kind="quiet"
            label={further.label}
            onPress={() => onDraft(further.then())}
            style={styles.further}
          />
        ) : null}
      </Flow>
      <Sheet
        open={stopping}
        onClose={() => setStopping(false)}
        title={words.close.title}
        closeButton={false}
        buttons={
          <>
            <Button label={words.close.keep} onPress={leave} />
            <Button kind="secondary" label={words.close.leave} onPress={leaveUnsaved} />
            <Button kind="quiet" label={words.close.stay} onPress={() => setStopping(false)} />
          </>
        }
      >
        <T>{words.close.body}</T>
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({ further: { alignSelf: "flex-start", paddingHorizontal: 0 } });
