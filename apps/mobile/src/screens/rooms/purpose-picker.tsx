import { roomWords } from "@clearing/content/rooms";
import type { RoomKind } from "@clearing/core";
import { PickOrWrite } from "@/components";

/** Pick an idea and change the words, or write one's own. What is on the line is what is kept. */
export function PurposePicker({
  kind,
  value,
  onChange,
}: {
  kind: RoomKind;
  value: string;
  onChange: (purpose: string) => void;
}) {
  const { title, label, placeholder } = roomWords.form.purpose;
  return (
    <PickOrWrite
      label={title}
      ideas={roomWords.kinds[kind].purposes}
      own={{ label, placeholder, maxLength: 160 }}
      // Nobody knows what a room with a name of its own is for.
      ownFirst={kind === "other"}
      value={value}
      onChange={onChange}
    />
  );
}
