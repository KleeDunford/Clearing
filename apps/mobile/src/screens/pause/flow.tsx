import { kitWords } from "@clearing/content/kit";
import {
  pauseFinishDone,
  pauseHelpWords,
  pauseStepWords,
  pauseWords,
  tripWords,
} from "@clearing/content/pause";
import {
  answersOf,
  canContinuePause,
  pauseBack,
  pauseHelp,
  pauseInFull,
  pauseNext,
  pauseProgress,
  pauseStep,
  pauseToChoice,
  priceUnclear,
  suggestVerdict,
  sureOfIt,
} from "@clearing/core";
import type { PauseDraft } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import type { ReactNode } from "react";
import { Button, Flow, Sheet, T } from "@/components";
import type { FlowProps } from "@/components";
import { commit, store, useToday } from "@/data";
import { tap } from "@/services/haptics";
import { deletePhoto } from "@/services/photos";
import { writePause } from "./save";
import { ChoiceStep } from "./steps/choice";
import { FinishStep, finishTitle, useNextThing } from "./steps/finish";
import { ItemStep } from "./steps/item";
import { QuestionsStep } from "./steps/questions";
import { RideStep } from "./steps/ride";
import { SpotStep } from "./steps/spot";
import { ThoughtsStep } from "./steps/thoughts";
import { TripStep } from "./steps/trip";
import { UrgeAgainStep, UrgeStep } from "./steps/urge";
import { VerdictStep } from "./steps/verdict";
import { isBlank, useKeptDraft } from "./use-kept-draft";

export interface StepProps {
  draft: PauseDraft;
  set: (patch: Partial<PauseDraft>) => void;
}

/** Every step after the first page: the choice of a quick Pause, and all of the longer ones. */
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
  /** Back from the first step of a longer one, to the page that opens it. */
  onStart: () => void;
}) {
  const router = useRouter();
  const today = useToday();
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
    const line = writePause(draft, endDraft());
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
      case "spot":
        return { ...words.spot, body: <SpotStep {...at} /> };
      case "questions":
        return { ...words.questions, body: <QuestionsStep {...at} /> };
      case "verdict":
        return {
          title: words.verdict.titles[suggestVerdict(answersOf(draft)).verdict],
          help: words.verdict.help,
          body: <VerdictStep {...at} />,
        };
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
      case "choice":
        return {
          title: words.choice.title,
          help: sureOfIt(draft) ? words.choice.helpNeeded : words.choice.help,
          body: (
            <ChoiceStep
              {...at}
              theirs={pauseHelp(store.getData(), draft, today).map(pauseHelpWords)}
            />
          ),
        };
      case "done":
        return {
          title: finishTitle(draft, today),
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

  return (
    <>
      <Flow
        step={step}
        // With no bar, this only says which side the next page comes in from.
        progress={quick ? { at: draft.trail.length, of: 10 } : pauseProgress(draft)}
        bar={!quick}
        onBack={draft.trail.length > 1 ? () => onDraft(pauseBack(draft)) : onStart}
        onClose={quick ? undefined : close}
        action={
          quick
            ? {
                icon: "life-buoy",
                label: kitWords.help,
                onPress: () => router.push("/help"),
              }
            : undefined
        }
        title={title}
        help={help}
        {...onward()}
      >
        {body}
        {quick && step === "choice" ? (
          <Button
            kind="quiet"
            label={pauseWords.toFull}
            onPress={() => onDraft(pauseInFull(draft))}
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
