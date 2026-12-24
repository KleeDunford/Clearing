import { notebookWords } from "@clearing/content/notebook";
import { reframeWords } from "@clearing/content/reframes";
import { addMemory, makeId } from "@clearing/core";
import type { MemoryInput } from "@clearing/core";
import { randomUUID } from "expo-crypto";
import { StyleSheet } from "react-native";
import { Button, Field, Groups, LeftHere, Screen, T, Taped, Written } from "@/components";
import { Spot } from "@/components/art";
import { store } from "@/data";
import type { PageDraft } from "@/data";
import { now } from "@/services/clock";
import { space, useDrawing } from "@/theme";

/** One sentence about a thing, on its way to the notebook. */
export type Sentence = Pick<MemoryInput, "item" | "sentence">;
export const NO_SENTENCE: Sentence = { item: "", sentence: "" };

/** They keep it. That is an ending like any other, and it says what the thing needs next. */
export function Kept({
  onBack,
  onWrite,
  onDone,
}: {
  onBack: () => void;
  onWrite: () => void;
  onDone: () => void;
}) {
  const words = reframeWords.kept;
  const { spot } = useDrawing();
  return (
    <Screen
      title={words.title}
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
      <T>{words.body}</T>
      <T>{words.place}</T>
    </Screen>
  );
}

/** What it is, and one sentence. What they write is held by the page above and kept there. */
export function WriteSentence({
  value,
  onChange,
  draft,
  onBack,
  onSaved,
}: {
  value: Sentence;
  onChange: (value: Sentence) => void;
  draft: PageDraft;
  onBack: () => void;
  onSaved: () => void;
}) {
  const words = reframeWords.sentence;
  const { itemLabel, itemPlaceholder, sentenceLabel, sentencePlaceholder } = notebookWords.memories;
  const save = () => {
    const at = now();
    const id = makeId(at, randomUUID());
    void draft.save(addMemory(store.getData(), { id, ...value }, at));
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
export function InNotebook({ value, onDone }: { value: Sentence; onDone: () => void }) {
  const words = reframeWords.written;
  const item = value.item.trim();
  return (
    <Screen title={words.title} sheet footer={<Button label={words.done} onPress={onDone} />}>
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
