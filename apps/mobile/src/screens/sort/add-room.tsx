import { activeRooms, addRoom, makeId } from "@clearing/core";
import type { Id, RoomKind } from "@clearing/core";
import { roomWords } from "@clearing/content/rooms";
import { sortWords } from "@clearing/content/sort";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import { Button, Field, say, Sheet, T } from "@/components";
import { commit, store } from "@/data";
import { KindPicker } from "@/screens/rooms/kind-picker";
import { now } from "@/services/clock";

const words = sortWords.addRoom;

/**
 * A room that isn't on their list yet, without leaving the sort. One press adds a kitchen. What the
 * room is for, and its steps, can wait until they open it.
 */
export function AddRoom({
  open,
  onClose,
  onPicked,
}: {
  open: boolean;
  onClose: () => void;
  onPicked: (id: Id) => void;
}) {
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");

  const close = (then: () => void) => {
    setNaming(false);
    setName("");
    then();
  };
  const add = (kind: RoomKind, called: string) => {
    const data = store.getData();
    const same = activeRooms(data).find((r) => r.name === called);
    const id = same?.id ?? makeId(now(), randomUUID());
    if (!same) void commit(addRoom(data, { id, kind, name: called, purpose: "" }, now()));
    say(words.added(called));
    close(() => onPicked(id));
  };
  const pick = (kind: RoomKind) =>
    kind === "other" ? setNaming(true) : add(kind, roomWords.kinds[kind].name);
  const addNamed = () => add("other", name.trim() || roomWords.kinds.other.name);

  return (
    <Sheet
      open={open}
      onClose={() => close(onClose)}
      title={words.title}
      buttons={naming ? <Button label={words.add} onPress={addNamed} /> : undefined}
    >
      <T tone="inkSoft">{words.help}</T>
      <KindPicker value={naming ? "other" : null} onChange={pick} />
      {naming ? (
        <Field
          autoFocus
          label={words.nameLabel}
          placeholder={words.namePlaceholder}
          value={name}
          onChangeText={setName}
          onSubmitEditing={addNamed}
          returnKeyType="done"
          maxLength={60}
        />
      ) : null}
    </Sheet>
  );
}
