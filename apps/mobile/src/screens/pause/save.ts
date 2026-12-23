import { rewardLine } from "@clearing/content/glade";
import { rewardSummary, savePause } from "@clearing/core";
import type { Change, PauseDraft } from "@clearing/core";
import { commit, store } from "@/data";
import { now } from "@/services/clock";
import { deletePhoto } from "@/services/photos";

/**
 * Saves the Pause, or corrects the one already saved from this draft. Leaving it, waiting and
 * taking it all come through here. Gives back what it brought to the clearing, which may be nothing.
 */
export function writePause(draft: PauseDraft, andAlso: readonly Change[] = []): string {
  const before = store.getData();
  const saving = commit([...savePause(before, draft, now()), ...andAlso]);
  const oldPhoto = before.pauses[draft.id]?.photoId;
  // Until this is saved, what is on the device still points at the old photo.
  if (oldPhoto && oldPhoto !== draft.photoId)
    void saving.then(() => store.getState().saveFailed || deletePhoto(oldPhoto));
  return rewardLine(rewardSummary(before, store.getData()));
}
