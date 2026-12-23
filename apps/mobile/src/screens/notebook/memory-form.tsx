import { addMemory, deleteMemory, makeId } from "@clearing/core";
import type { Id } from "@clearing/core";
import { notebookWords } from "@clearing/content/notebook";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import { Field, PhotoField } from "@/components";
import { commit, store } from "@/data";
import { now } from "@/services/clock";
import { deletePhoto } from "@/services/photos";
import { FormPage } from "./form-page";
import { TakeOut } from "./take-out";
import { useLeave } from "./use-leave";

const words = notebookWords.memories;

/** A photo, a name and a sentence. Any one of them is enough. */
export function MemoryForm({ id }: { id: Id }) {
  const leave = useLeave("memories");
  const [before] = useState(() => store.getData().memories[id]);
  const [item, setItem] = useState(before?.item ?? "");
  const [sentence, setSentence] = useState(before?.sentence ?? "");
  const [photoId, setPhotoId] = useState(before?.photoId ?? null);
  const [adding, setAdding] = useState(false);
  const savedPhoto = before?.photoId ?? null;
  const blank = !item.trim() && !sentence.trim() && !photoId;

  const save = () => {
    const input = { id: before?.id ?? makeId(now(), randomUUID()), item, sentence, photoId };
    void commit(addMemory(store.getData(), input, now()));
    if (savedPhoto && savedPhoto !== photoId) deletePhoto(savedPhoto);
    leave();
  };
  /** A photo added on this page and never saved has nowhere to belong. */
  const dropAndLeave = () => {
    if (photoId && photoId !== savedPhoto) deletePhoto(photoId);
    leave();
  };
  const takeOut = () => {
    void commit(deleteMemory(store.getData(), id));
    for (const photo of new Set([savedPhoto, photoId])) if (photo) deletePhoto(photo);
    leave();
  };

  return (
    <FormPage
      title={before ? notebookWords.edit : words.add}
      help={before ? undefined : words.help}
      saveLabel={notebookWords.save}
      missing={blank ? words.missing : null}
      changed={
        item !== (before?.item ?? "") ||
        sentence !== (before?.sentence ?? "") ||
        photoId !== savedPhoto ||
        adding
      }
      busy={adding}
      onSave={save}
      onLeave={dropAndLeave}
    >
      <PhotoField
        id={photoId}
        item={item}
        onChange={setPhotoId}
        savedId={savedPhoto}
        onBusy={setAdding}
      />
      <Field
        label={words.itemLabel}
        placeholder={words.itemPlaceholder}
        value={item}
        onChangeText={setItem}
      />
      <Field
        label={words.sentenceLabel}
        placeholder={words.sentencePlaceholder}
        value={sentence}
        onChangeText={setSentence}
        multiline
      />
      {before ? <TakeOut words={words.confirmDelete} onTakeOut={takeOut} /> : null}
    </FormPage>
  );
}
