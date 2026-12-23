import { MINUTE_MS, sortedFor } from "@clearing/core";
import type { SortDraft } from "@clearing/core";
import { categoryLabels, sortWords } from "@clearing/content/sort";
import { Button, Screen, T } from "@/components";
import { Spot } from "@/components/art";
import { now } from "@/services/clock";

/** A session was left half-way. They choose what happens to it. */
export function Resume({
  draft,
  onCarryOn,
  onStartOver,
}: {
  draft: SortDraft;
  onCarryOn: () => void;
  onStartOver: () => void;
}) {
  const { resume, sorting } = sortWords;
  const sorted = sortedFor(draft.timer, now());
  return (
    <Screen
      back
      title={resume.title}
      lede={resume.body}
      footer={
        <>
          <Button label={resume.carryOn} onPress={onCarryOn} />
          <Button label={resume.startOver} kind="secondary" onPress={onStartOver} />
        </>
      }
    >
      <Spot name="shelf" size={120} />
      <T as="heading">{draft.area.trim() || categoryLabels[draft.category].label}</T>
      {sorted ? <T tone="inkSoft">{sorting.timeSpoken(Math.floor(sorted / MINUTE_MS))}</T> : null}
    </Screen>
  );
}
