import {
  canContinuePause,
  draftOf,
  dropDraft,
  newPauseDraft,
  pauseInFull,
  pauseStep,
} from "@clearing/core";
import type { PauseDraft } from "@clearing/core";
import { randomUUID } from "expo-crypto";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StepSwap } from "@/components/motion";
import { commit, store, useData, useToday } from "@/data";
import { now } from "@/services/clock";
import { deletePhoto } from "@/services/photos";
import { PauseFlow } from "./flow";
import { Resume } from "./resume";
import { writePause } from "./save";
import { Start } from "./start";
import type { LongPause } from "./start";

/**
 * /pause. Something is tempting them. The page opens on one question, and the choice is right after
 * it: they may be standing at the curb with one hand free.
 */
export function PauseScreen() {
  const router = useRouter();
  const today = useToday();
  const [draft, setDraft] = useState(() => newPauseDraft(now(), randomUUID()));
  /** Null until it is saved. Then what it brought to the clearing, which may be nothing. */
  const [earned, setEarned] = useState<string | null>(null);
  /** The longer way they asked for, when another one is still half-way. */
  const [asked, setAsked] = useState<LongPause | null>(null);
  const unfinished = draftOf<PauseDraft>(useData(), "pause");
  // A quick one is never kept: it is two taps from the start.
  const kept = unfinished?.length === "quick" ? null : unfinished;
  /** They came back to the first page from it a moment ago, and what they typed came along. */
  const sameOne = kept?.id === draft.id;

  const leave = () => {
    // They came all the way back from the last page. What they see is what stays saved.
    if (earned !== null && canContinuePause(draft, today, "choice")) writePause(draft);
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };
  const begin = (next: PauseDraft) => {
    setAsked(null);
    setEarned(null);
    setDraft(next);
  };
  /** What they said about its place comes along to the questions. */
  const beginLong = (length: LongPause) => {
    if (length === "trip") return begin(newPauseDraft(now(), randomUUID(), { length }));
    const from = earned === null ? draft : newPauseDraft(now(), randomUUID());
    begin(pauseInFull(store.getData(), from));
  };

  const view = asked
    ? "resume"
    : draft.length === "quick" && pauseStep(draft) === "spot"
      ? "start"
      : "flow";
  // The page turns between these too, and a screen reader is moved to the new title.
  return (
    <StepSwap stepKey={view} direction={view === "start" ? "back" : "forward"} question>
      {view === "start" ? (
        <Start
          draft={draft}
          kept={sameOne ? null : kept}
          onDraft={setDraft}
          onCarryOn={begin}
          onLong={(length) =>
            kept && !(sameOne && length === "full") ? setAsked(length) : beginLong(length)
          }
          onBack={leave}
        />
      ) : view === "flow" ? (
        <PauseFlow
          draft={draft}
          onDraft={setDraft}
          earned={earned}
          onEarned={setEarned}
          onStart={() => begin(newPauseDraft(now(), randomUUID()))}
        />
      ) : kept && asked ? (
        <Resume
          draft={kept}
          onBack={() => setAsked(null)}
          onCarryOn={() => begin(kept)}
          onStartOver={() => {
            void commit(dropDraft(store.getData(), "pause"));
            if (kept.photoId) deletePhoto(kept.photoId);
            beginLong(asked);
          }}
        />
      ) : null}
    </StepSwap>
  );
}
