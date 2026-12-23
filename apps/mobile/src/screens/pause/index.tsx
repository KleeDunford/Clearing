import { draftOf, dropDraft, newPauseDraft } from "@clearing/core";
import type { PauseDraft, PauseLength } from "@clearing/core";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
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

  if (draft) return <PauseFlow first={draft} />;
  if (kept)
    return (
      <Resume
        draft={kept}
        onCarryOn={() => setDraft(kept)}
        onStartOver={() => {
          void commit(dropDraft(store.getData(), "pause"));
          if (kept.photoId) deletePhoto(kept.photoId);
          setKept(null);
        }}
      />
    );
  return (
    <Start
      onStart={(length: PauseLength) => setDraft(newPauseDraft(now(), randomUUID(), { length }))}
    />
  );
}
