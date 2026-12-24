import { rewardLine } from "@clearing/content/glade";
import { openOnramp, profileOf, rewardSummary, savePause, stopOnramp } from "@clearing/core";
import type { Change, PauseDraft } from "@clearing/core";
import { commit, store } from "@/data";
import { now } from "@/services/clock";
import { deletePhoto } from "@/services/photos";

/**
 * Saves what they chose, or corrects what is already saved from this draft. Leaving it, waiting and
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

/**
 * Somebody who came straight here from a link has not met the welcome. What they save comes up on
 * Today, so Today is what opens from now on, the same as after "Stop for now" in the welcome. The
 * rest of the welcome waits there for them.
 */
export function todayIsOpen(): Change[] {
  const data = store.getData();
  if (profileOf(data).onrampDoneAt !== null) return [];
  return stopOnramp(data, { ...openOnramp(data), audience: "me" }, now());
}
