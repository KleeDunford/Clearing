import { createMaybeBox, makeId, maybeRevisitDate } from "@clearing/core";
import type { MaybeBox } from "@clearing/core";
import { maybeWords } from "@clearing/content/maybe";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import { commit, store, useToday } from "@/data";
import { FormPage } from "@/screens/notebook/form-page";
import { now } from "@/services/clock";
import { BoxFields } from "./box-fields";
import type { BoxDetails } from "./box-fields";

/** A new box, or changes to one that is waiting. */
export function BoxForm({
  box,
  onSaved,
  onLeave,
}: {
  box?: MaybeBox;
  onSaved: (box: MaybeBox) => void;
  onLeave: () => void;
}) {
  const today = useToday();
  const [first] = useState<BoxDetails>(
    () => box ?? { label: "", where: "", revisitOn: maybeRevisitDate(today) },
  );
  const [details, setDetails] = useState(first);
  const changed =
    details.label !== first.label ||
    details.where !== first.where ||
    details.revisitOn !== first.revisitOn;

  const save = () => {
    const id = box?.id ?? makeId(now(), randomUUID());
    const { label, where, revisitOn } = details;
    void commit(createMaybeBox(store.getData(), { id, label, where, revisitOn }, now()));
    onSaved(store.getData().maybeBoxes[id]!);
  };

  return (
    <FormPage
      title={box ? maybeWords.change : maybeWords.form.title}
      saveLabel={maybeWords.form.save}
      changed={changed}
      onSave={save}
      onLeave={onLeave}
    >
      <BoxFields box={details} onChange={setDetails} />
    </FormPage>
  );
}
