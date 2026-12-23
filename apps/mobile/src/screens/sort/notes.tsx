import { discomfortGap, sortNext } from "@clearing/core";
import type { SortDraft } from "@clearing/core";
import { toOptions } from "@clearing/content/pause";
import { beliefLabels } from "@clearing/content/reframes";
import { sortWords } from "@clearing/content/sort";
import { StyleSheet, View } from "react-native";
import { Button, Chips, Field, T } from "@/components";
import { space } from "@/theme";
import { Gap } from "./gap";
import { Question } from "./question";
import type { StepProps } from "./session";

const words = sortWords.notes;

/** What happened has the page to itself first. Writing about it is below, for whoever wants to. */
export const notesTitle = (draft: SortDraft) => (gapOf(draft) ? sortWords.gap.title : words.title);

export function NotesStep({ draft, edit }: StepProps) {
  const gap = gapOf(draft);
  return (
    <View style={styles.step}>
      {gap ? <Gap gap={gap} /> : null}
      <View style={styles.intro}>
        {gap ? <T as="heading">{words.title}</T> : null}
        <T tone="inkSoft">{words.intro}</T>
      </View>
      <Field
        label={words.hardestLabel}
        placeholder={words.hardestPlaceholder}
        value={draft.hardest}
        onChangeText={(hardest) => edit({ hardest })}
      />
      <Question label={words.beliefsLabel}>
        <Chips
          label={words.beliefsLabel}
          options={toOptions(beliefLabels)}
          value={draft.beliefs}
          onChange={(beliefs) => edit({ beliefs })}
        />
      </Question>
      <Field
        label={words.easierLabel}
        placeholder={words.easierPlaceholder}
        value={draft.easier}
        onChangeText={(easier) => edit({ easier })}
      />
    </View>
  );
}

export function NotesFooter({ draft, move }: StepProps) {
  const wrote = draft.hardest.trim() || draft.easier.trim() || draft.beliefs.length;
  return <Button label={wrote ? sortWords.next : sortWords.skip} onPress={() => move(sortNext)} />;
}

/** As it will be saved: the hardest moment can't have been easier than the end. */
export function gapOf({ predicted, peak, end }: SortDraft) {
  if (predicted === null || peak === null) return null;
  const hardest = end !== null && end > peak ? end : peak;
  return discomfortGap({ predicted, peak: hardest, end });
}

const styles = StyleSheet.create({ step: { gap: space.xl }, intro: { gap: space.s } });
