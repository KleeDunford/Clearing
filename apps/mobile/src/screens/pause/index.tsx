import { draftOf, dropDraft, newPauseDraft } from "@clearing/core";
import type { PauseDraft, PauseLength } from "@clearing/core";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import { StepSwap } from "@/components/motion";
import { commit, store } from "@/data";
import { now } from "@/services/clock";
import { deletePhoto } from "@/services/photos";
import { PauseFlow } from "./flow";
import { Resume } from "./resume";
import { Start } from "./start";

/** /pause. Something is tempting them: pick a length, or go on with the one they left. */
export function PauseScreen() {
  const [kept, setKept] = useState(() => draftOf<PauseDraft>(store.getData(), "pause"));
  const [draft, setDraft] = useState<PauseDraft | null>(null);

  // The page turns between these too, and a screen reader is moved to the new title.
  return (
    <StepSwap stepKey={draft ? "flow" : kept ? "resume" : "start"}>
      {draft ? (
        <PauseFlow first={draft} />
      ) : kept ? (
        <Resume
          draft={kept}
          onCarryOn={() => setDraft(kept)}
          onStartOver={() => {
            void commit(dropDraft(store.getData(), "pause"));
            if (kept.photoId) deletePhoto(kept.photoId);
            setKept(null);
          }}
        />
      ) : (
        <Start
          onStart={(length: PauseLength) =>
            setDraft(newPauseDraft(now(), randomUUID(), { length }))
          }
        />
      )}
    </StepSwap>
  );
}
