import { createMaybeBox, makeId, maybeDayFor } from "@clearing/core";
import type { Change, Id, MaybeBox } from "@clearing/core";
import { maybeWords } from "@clearing/content/maybe";
import { randomUUID } from "expo-crypto";
import { store, useDraft, useToday } from "@/data";
import { FormPage } from "@/screens/notebook/form-page";
import { now } from "@/services/clock";
import { BoxFields } from "./box-fields";
import type { BoxDetails } from "./box-fields";

/** A new box, or changes to one that is waiting. */
export function BoxForm({
  box,
  one,
  onSaved,
  onLeave,
}: {
  box?: MaybeBox;
  /** A box for one thing they are stuck on: its id, what it could be called, and all that is saved. */
  one?: { id: Id; label: string; save: (box: BoxDetails) => Change[] };
  onSaved: (box: MaybeBox) => void;
  onLeave: () => void;
}) {
  const today = useToday();
  const [details, setDetails, draft] = useDraft<BoxDetails>(`maybe:${box?.id ?? "new"}`, {
    label: box?.label ?? one?.label ?? "",
    where: box?.where ?? "",
    revisitOn: box?.revisitOn ?? maybeDayFor(store.getData(), today),
  });

  const save = () => {
    const id = box?.id ?? one?.id ?? makeId(now(), randomUUID());
    const { label, where, revisitOn } = details;
    void draft.save(
      one?.save(details) ?? createMaybeBox(store.getData(), { id, label, where, revisitOn }, now()),
    );
    onSaved(store.getData().maybeBoxes[id]!);
  };

  return (
    <FormPage
      title={box ? maybeWords.change : maybeWords.form.title}
      saveLabel={maybeWords.form.save}
      draft={draft}
      sheet={!!one}
      onSave={save}
      onLeave={onLeave}
    >
      <BoxFields box={details} onChange={setDetails} />
    </FormPage>
  );
}
