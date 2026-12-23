import { rewardLine } from "@clearing/content/glade";
import { pauseStepWords, pauseWords, tripWords } from "@clearing/content/pause";
import {
  answersOf,
  canContinuePause,
  pauseBack,
  pauseInFull,
  pauseNext,
  pauseProgress,
  pauseStep,
  pauseToChoice,
  rewardSummary,
  savePause,
  suggestVerdict,
  verdictOf,
} from "@clearing/core";
import type { PauseDraft, PauseStep } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import type { ReactNode } from "react";
import { Button, Flow, Sheet, T } from "@/components";
import { commit, store, useToday } from "@/data";
import { now } from "@/services/clock";
import { tap } from "@/services/haptics";
import { deletePhoto } from "@/services/photos";
import { ChoiceStep } from "./steps/choice";
import { FinishFooter, FinishStep, finishTitle } from "./steps/finish";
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

/** Steps where moving on with nothing filled in is a skip, and the button says so. */
const ANSWERED: Partial<Record<PauseStep, (d: PauseDraft) => boolean>> = {
  item: (d) => !!(d.item.trim() || d.place || d.photoId || d.price !== null),
  spot: (d) => d.answers.whereLive !== undefined,
  questions: (d) => Object.keys(d.answers).some((q) => q !== "whereLive"),
  urge: (d) => d.urgeBefore !== null || d.beliefs.length > 0 || d.feeling !== null,
  urgeAgain: (d) => d.urgeAfter !== null,
};

export function PauseFlow({ first }: { first: PauseDraft }) {
  const router = useRouter();
  const today = useToday();
  const [draft, setDraft] = useState(first);
  const [stopping, setStopping] = useState(false);
  const [problem, setProblem] = useState(false);
  /** A photo is on its way in. The buttons onward wait the few seconds it takes. */
  const [adding, setAdding] = useState(false);
  /** Null until it is saved. Then what it brought to the clearing, which may be nothing. */
  const [earned, setEarned] = useState<string | null>(null);
  const endDraft = useKeptDraft(draft);

  const step = pauseStep(draft);
  const words = pauseStepWords(draft.length);
  const set = (patch: Partial<PauseDraft>) => {
    setProblem(false);
    setDraft((d) => ({ ...d, ...patch }));
  };

  const leave = () => (router.canGoBack() ? router.back() : router.replace("/"));
  const close = () => {
    // They came back from the last screen. What they see is what stays saved.
    if (earned !== null) {
      if (step !== "done" && canContinuePause(draft, today, "choice")) write();
      return leave();
    }
    if (isBlank(draft)) leave();
    else setStopping(true);
  };
  const leaveUnsaved = () => {
    void commit(endDraft());
    if (draft.photoId) deletePhoto(draft.photoId);
    leave();
  };

  /** Leaving it, waiting and taking it all come through here. Gives back what it brought. */
  const write = (): string => {
    const before = store.getData();
    const saving = commit([...savePause(before, draft, now()), ...endDraft()]);
    const oldPhoto = before.pauses[draft.id]?.photoId;
    // Until this is saved, what is on the device still points at the old photo.
    if (oldPhoto && oldPhoto !== draft.photoId)
      void saving.then(() => store.getState().saveFailed || deletePhoto(oldPhoto));
    return rewardLine(rewardSummary(before, store.getData()));
  };
  const save = () => {
    if (!canContinuePause(draft, today)) return setProblem(true);
    const line = write();
    setEarned((first) => first || line);
    tap("done");
    setDraft(pauseNext(draft));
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
      case "choice": {
        // A suggestion they never saw is not something to remind them of.
        const needed = draft.trail.includes("verdict") && verdictOf(draft) === "needed";
        return {
          title: words.choice.title,
          help: needed ? words.choice.helpNeeded : words.choice.help,
          body: <ChoiceStep {...at} />,
        };
      }
      case "done":
        return {
          title: finishTitle(draft, today),
          body: <FinishStep draft={draft} earned={earned} />,
        };
    }
  };
  const { title, help, body } = frame();

  const onNext = () => setDraft(pauseNext(draft));
  const skipping = ANSWERED[step] ? !ANSWERED[step](draft) : false;
  const next =
    step === "trip" ? tripWords.trip.next : step === "ride" ? words.ride.ready : words.next;
  const canDecide = step !== "trip";

  const footer =
    step === "done" ? (
      <FinishFooter draft={draft} onDone={leave} />
    ) : step === "choice" ? (
      <>
        {problem ? (
          <T tone="clay" accessibilityLiveRegion="assertive" center>
            {draft.outcome === "waiting" ? words.choice.missingDate : words.choice.missing}
          </T>
        ) : null}
        <Button label={words.choice.save} onPress={save} />
      </>
    ) : (
      <>
        <Button
          kind={skipping ? "secondary" : "primary"}
          label={skipping ? words.skip : next}
          busy={adding}
          onPress={onNext}
        />
        {canDecide ? (
          <Button
            kind="quiet"
            label={words.toChoice}
            disabled={adding}
            onPress={() => setDraft(pauseToChoice(draft))}
          />
        ) : null}
      </>
    );

  /** From the spot, the questions come next. From the choice, core goes back to what was skipped. */
  const toFull = () => {
    const full = pauseInFull(draft);
    setDraft(step === "spot" ? pauseNext(full) : full);
  };
  const canThink = draft.length === "quick" && (step === "spot" || step === "choice");

  return (
    <>
      <Flow
        step={step}
        progress={pauseProgress(draft)}
        onBack={draft.trail.length > 1 ? () => setDraft(pauseBack(draft)) : undefined}
        onClose={close}
        title={title}
        help={help}
        footer={footer}
      >
        {body}
        {canThink ? <Button kind="quiet" label={pauseWords.toFull} onPress={toFull} /> : null}
      </Flow>
      <Sheet
        open={stopping}
        onClose={() => setStopping(false)}
        title={words.close.title}
        closeButton={false}
      >
        <T>{words.close.body}</T>
        <Button label={words.close.keep} onPress={leave} />
        <Button kind="secondary" label={words.close.leave} onPress={leaveUnsaved} />
        <Button kind="quiet" label={words.close.stay} onPress={() => setStopping(false)} />
      </Sheet>
    </>
  );
}
