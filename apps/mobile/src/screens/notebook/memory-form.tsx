import { addMemory, deleteMemory, makeId } from "@clearing/core";
import type { Id } from "@clearing/core";
import { notebookWords } from "@clearing/content/notebook";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import { Field, PhotoField, say } from "@/components";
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
    const old = savedPhoto !== photoId ? [savedPhoto] : [];
    void commit(addMemory(store.getData(), input, now())).then(() => deleteOnceSaved(old));
    say(notebookWords.saved);
    leave();
  };
  /** A photo added on this page and never saved has nowhere to belong. */
  const dropAndLeave = () => {
    if (photoId && photoId !== savedPhoto) deletePhoto(photoId);
    leave();
  };
  const takeOut = () => {
    const photos = [savedPhoto, photoId];
    void commit(deleteMemory(store.getData(), id)).then(() => deleteOnceSaved(photos));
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
        ruled
        label={words.sentenceLabel}
        placeholder={words.sentencePlaceholder}
        value={sentence}
        onChangeText={setSentence}
      />
      {before ? <TakeOut words={words.confirmDelete} onTakeOut={takeOut} /> : null}
    </FormPage>
  );
}

/**
 * While the change isn't saved, what is on the device still points at the photo. It is let go with
 * the other forgotten ones at a later start (`removeOrphans`).
 */
function deleteOnceSaved(photos: (Id | null)[]) {
  if (store.getState().saveFailed) return;
  for (const photo of new Set(photos)) if (photo) deletePhoto(photo);
}
