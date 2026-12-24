import { addMemory, deleteMemory, makeId } from "@clearing/core";
import type { Id, MemoryInput } from "@clearing/core";
import { notebookWords } from "@clearing/content/notebook";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import { Field, PhotoField, say } from "@/components";
import { store, useDraft } from "@/data";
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
  const [value, setValue, draft] = useDraft<Required<Omit<MemoryInput, "id">>>(
    `notebook:memories:${before ? id : "new"}`,
    {
      item: before?.item ?? "",
      sentence: before?.sentence ?? "",
      photoId: before?.photoId ?? null,
    },
  );
  const { item, sentence, photoId } = value;
  const [adding, setAdding] = useState(false);
  const savedPhoto = before?.photoId ?? null;
  const blank = !item.trim() && !sentence.trim() && !photoId;

  const save = () => {
    const input = { id: before?.id ?? makeId(now(), randomUUID()), item, sentence, photoId };
    const old = savedPhoto !== photoId ? [savedPhoto] : [];
    void draft.save(addMemory(store.getData(), input, now())).then(() => deleteOnceSaved(old));
    say(notebookWords.saved);
    leave();
  };
  const takeOut = () => {
    const photos = [savedPhoto, photoId];
    void draft.save(deleteMemory(store.getData(), id)).then(() => deleteOnceSaved(photos));
    leave();
  };

  return (
    <FormPage
      title={before ? notebookWords.edit : words.add}
      help={before ? undefined : words.help}
      saveLabel={notebookWords.save}
      missing={blank ? words.missing : null}
      draft={draft}
      busy={adding}
      onSave={save}
      onLeave={leave}
    >
      <PhotoField
        id={photoId}
        item={item}
        // It can take a while to come in, and they may be typing meanwhile.
        onChange={(photo) => setValue((now) => ({ ...now, photoId: photo }))}
        savedId={savedPhoto}
        onBusy={setAdding}
      />
      <Field
        label={words.itemLabel}
        placeholder={words.itemPlaceholder}
        value={item}
        onChangeText={(item) => setValue({ ...value, item })}
      />
      <Field
        multiline
        label={words.sentenceLabel}
        placeholder={words.sentencePlaceholder}
        value={sentence}
        onChangeText={(sentence) => setValue({ ...value, sentence })}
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
