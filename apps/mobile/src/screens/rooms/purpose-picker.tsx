import { roomWords } from "@clearing/content/rooms";
import type { RoomKind } from "@clearing/core";
import { ChoiceList, Field } from "@/components";

/** Tap an idea and change the words, or write one's own. What is in the box is what is kept. */
export function PurposePicker({
  kind,
  value,
  onChange,
}: {
  kind: RoomKind;
  value: string;
  onChange: (purpose: string) => void;
}) {
  const words = roomWords.form.purpose;
  return (
    <>
      <ChoiceList
        label={words.title}
        options={roomWords.kinds[kind].purposes.map((p) => ({ value: p, label: p }))}
        value={value}
        onChange={onChange}
      />
      <Field
        label={words.label}
        placeholder={words.placeholder}
        value={value}
        onChangeText={onChange}
        multiline
        maxLength={160}
      />
    </>
  );
}
