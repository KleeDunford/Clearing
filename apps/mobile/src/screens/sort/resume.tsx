import { MINUTE_MS, sortedFor } from "@clearing/core";
import type { SortDraft } from "@clearing/core";
import { categoryLabels, placeName, sortWords } from "@clearing/content/sort";
import { Button, Screen, T } from "@/components";
import { Spot } from "@/components/art";
import { store } from "@/data";
import { now } from "@/services/clock";

/** A session was left half-way. They choose what happens to it. */
export function Resume({
  draft,
  onCarryOn,
  onAnother,
}: {
  draft: SortDraft;
  onCarryOn: () => void;
  onAnother: () => void;
}) {
  const begun = draft.trail.includes("sorting");
  const words = begun ? sortWords.resume : sortWords.resumeEarly;
  const minutes = Math.floor(sortedFor(draft.timer, now()) / MINUTE_MS);
  const room = store.getData().rooms[draft.roomId ?? ""]?.name;
  return (
    <Screen
      back
      title={words.title}
      lede={words.body}
      footer={
        <>
          <Button label={words.carryOn} onPress={onCarryOn} />
          <Button label={words.startOver} kind="secondary" onPress={onAnother} />
        </>
      }
    >
      <Spot name="drawer" size={132} trim />
      <T as="heading">{placeName(draft, room) || categoryLabels[draft.category].label}</T>
      {begun ? <T tone="inkSoft">{sortWords.sorting.timeSpoken(minutes)}</T> : null}
    </Screen>
  );
}
