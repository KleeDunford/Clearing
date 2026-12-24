import { sortMinutes, sortResume, sortStep, startedPlaces } from "@clearing/core";
import type { SortDraft } from "@clearing/core";
import { categoryLabels, placeName, resumeTitle, sortWords } from "@clearing/content/sort";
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
  const data = store.getData();
  // The same minutes as on Today and in the room. Said here, and not again once the clock runs.
  const place = begun && startedPlaces(data, undefined, now()).find((p) => p.sortId === null);
  const name = placeName(draft, data.rooms[draft.roomId ?? ""]?.name);
  const carryOn =
    sortStep(draft) === "sorting"
      ? sortWords.resume.carryOnFor(sortMinutes(sortResume(draft, now())))
      : words.carryOn;
  return (
    <Screen
      back
      title={resumeTitle(draft, name)}
      lede={begun ? sortWords.resume.body : undefined}
      footer={
        <>
          <Button label={carryOn} onPress={onCarryOn} />
          <Button label={words.startOver} kind="secondary" onPress={onAnother} />
        </>
      }
    >
      <Spot name="drawer" size={132} trim />
      <T as="heading">{name || categoryLabels[draft.category].label}</T>
      {place ? <T tone="inkSoft">{sortWords.sorting.timeSpoken(place.minutes)}</T> : null}
    </Screen>
  );
}
