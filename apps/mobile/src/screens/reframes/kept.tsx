import { kitWords } from "@clearing/content/kit";
import { notebookWords } from "@clearing/content/notebook";
import { onDay } from "@clearing/content/pause";
import { reframeWords } from "@clearing/content/reframes";
import { lastDayLine, wayLabels } from "@clearing/content/sort";
import { addMemory } from "@clearing/core";
import type { Id, MemoryInput } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { Button, Field, Groups, LeftHere, Screen, T, Taped, Written } from "@/components";
import { Spot } from "@/components/art";
import { store, useToday } from "@/data";
import type { PageDraft } from "@/data";
import { now } from "@/services/clock";
import { space, useDrawing } from "@/theme";
import type { WhereItGoes } from "./goes";

/** One sentence about a thing, on its way to the notebook. */
export type Sentence = Pick<MemoryInput, "item" | "sentence">;
export const NO_SENTENCE: Sentence = { item: "", sentence: "" };

/** They keep it. That is an ending like any other, and it says what the thing needs next. */
export function Kept({
  notMine,
  onBack,
  onWrite,
  onDone,
}: {
  /** It is somebody else's: it stays until they say. */
  notMine: boolean;
  onBack: () => void;
  onWrite: () => void;
  onDone: () => void;
}) {
  const words = reframeWords.kept;
  const { title, place } = notMine ? words.forNow : words;
  const { spot } = useDrawing();
  return (
    <Screen
      title={title}
      back={onBack}
      sheet
      footer={
        <>
          <Button label={words.done} onPress={onDone} />
          <Button kind="quiet" label={reframeWords.write} onPress={onWrite} />
        </>
      }
    >
      <Spot name="shelf" size={spot} trim />
      <T>{place}</T>
    </Screen>
  );
}

/** It leaves: on which day, how, and where to find it until then. */
export function Leaves({
  value: { item, plan },
  onBack,
  onDone,
}: {
  value: WhereItGoes;
  onBack: () => void;
  onDone: () => void;
}) {
  const words = reframeWords.leaves;
  const { spot } = useDrawing();
  const today = useToday();
  const name = item.trim();
  return (
    <Screen
      title={words.title(onDay(plan.when, today))}
      back={onBack}
      sheet
      footer={<Button label={words.done} onPress={onDone} />}
    >
      <Spot name="bundle" size={spot} trim />
      <View>
        {name ? <T as="strong">{name}</T> : null}
        {plan.way ? <T>{wayLabels[plan.way].label}</T> : null}
        {plan.backBy ? <T>{lastDayLine(plan, today, false)}</T> : null}
      </View>
      <T>{words.where}</T>
    </Screen>
  );
}

/** What it is, and one sentence. What they write is held by the page above and kept there. */
export function WriteSentence({
  id,
  value,
  onChange,
  draft,
  onBack,
  onSaved,
}: {
  /** Of the note it becomes. Saving it again changes that one. */
  id: Id;
  value: Sentence;
  onChange: (value: Sentence) => void;
  draft: PageDraft;
  onBack: () => void;
  onSaved: () => void;
}) {
  const words = reframeWords.sentence;
  const { itemLabel, itemPlaceholder, sentenceLabel, sentencePlaceholder } = notebookWords.memories;
  const save = () => {
    void draft.save(addMemory(store.getData(), { id, ...value }, now()));
    onSaved();
  };
  return (
    <Screen
      title={words.title}
      lede={words.help}
      back={onBack}
      sheet
      footer={
        <Button label={words.save} onPress={save} needs={!value.sentence.trim() && words.missing} />
      }
    >
      <LeftHere draft={draft} />
      <Groups>
        <Field
          label={sentenceLabel}
          asked
          multiline
          placeholder={sentencePlaceholder}
          value={value.sentence}
          onChangeText={(sentence) => onChange({ ...value, sentence })}
          maxLength={300}
        />
        <Field
          label={itemLabel}
          placeholder={itemPlaceholder}
          value={value.item}
          onChangeText={(item) => onChange({ ...value, item })}
          maxLength={80}
          returnKeyType="done"
        />
      </Groups>
    </Screen>
  );
}

/** It is saved: their sentence, the way it lies in the notebook. */
export function InNotebook({
  value,
  onNext,
  onBack,
  onDone,
}: {
  value: Sentence;
  /** To what happens to the thing, while they haven't said. */
  onNext: (() => void) | null;
  onBack: () => void;
  onDone: () => void;
}) {
  const words = reframeWords.written;
  const item = value.item.trim();
  return (
    <Screen
      title={words.title}
      back={onBack}
      sheet
      footer={
        onNext ? (
          <>
            <Button label={kitWords.next} onPress={onNext} />
            <Button kind="quiet" label={words.done} onPress={onDone} />
          </>
        ) : (
          <Button label={words.done} onPress={onDone} />
        )
      }
    >
      <Taped style={styles.note}>
        <Written>{`“${value.sentence.trim()}”`}</Written>
        {item ? (
          <T as="small" tone="inkSoft">
            {item}
          </T>
        ) : null}
      </Taped>
      <T>{words.body}</T>
    </Screen>
  );
}

const styles = StyleSheet.create({ note: { padding: space.l, gap: space.s } });
