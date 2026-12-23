import { sortNext } from "@clearing/core";
import { toOptions } from "@clearing/content/pause";
import { beliefLabels } from "@clearing/content/reframes";
import { sortWords } from "@clearing/content/sort";
import { Field, Group, Groups, TickList } from "@/components";
import type { StepProps } from "./session";

const words = sortWords.notes;

/** Opened from the last page, by whoever wants to write. What is typed is kept, whichever way they leave. */
export function NotesStep({ draft, edit }: StepProps) {
  return (
    <Groups>
      <Field
        label={words.hardestLabel}
        placeholder={words.hardestPlaceholder}
        value={draft.hardest}
        onChangeText={(hardest) => edit({ hardest })}
        multiline
      />
      <Field
        label={words.easierLabel}
        placeholder={words.easierPlaceholder}
        value={draft.easier}
        onChangeText={(easier) => edit({ easier })}
        multiline
      />
      <Group label={words.beliefsLabel}>
        <TickList
          label={words.beliefsLabel}
          options={toOptions(beliefLabels)}
          value={draft.beliefs}
          onChange={(beliefs) => edit({ beliefs })}
        />
      </Group>
    </Groups>
  );
}

export const notesButtons = ({ move }: StepProps) => ({
  next: { label: words.save, onPress: () => move(sortNext) },
});
