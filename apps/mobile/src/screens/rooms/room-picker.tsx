import { roomWords } from "@clearing/content/rooms";
import { activeRooms, addRoom, makeId } from "@clearing/core";
import type { Id, RoomKind } from "@clearing/core";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Field, say, Sheet, useGroupKeys } from "@/components";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { space } from "@/theme";
import { ROOM_ART } from "./drawings";
import { KindPicker } from "./kind-picker";
import { RoomTile } from "./room-tile";

const words = roomWords.picker;

/**
 * Which room something belongs to: the rooms they have, drawn, and a last tile that adds one
 * without leaving the page. For every screen that asks for a room.
 *
 *   <RoomPicker value={roomId} onChange={setRoomId} />
 *
 * A second tap on the one that is picked takes it back when `optional`: `onChange(null)`.
 */
export function RoomPicker({
  label = words.label,
  value,
  onChange,
  optional,
}: {
  /** Read out before the rooms. */
  label?: string;
  value: Id | null;
  onChange: (roomId: Id | null) => void;
  optional?: boolean;
}) {
  const rooms = activeRooms(useData());
  const group = useGroupKeys();
  const [adding, setAdding] = useState(false);
  return (
    <View>
      <View
        ref={group}
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
        style={styles.grid}
      >
        {rooms.map((room) => (
          <RoomTile
            key={room.id}
            name={room.name}
            art={ROOM_ART[room.kind]}
            on={room.id === value}
            onPress={() => onChange(optional && room.id === value ? null : room.id)}
          />
        ))}
        <RoomTile
          adds
          name={rooms.length ? words.another : words.first}
          onPress={() => setAdding(true)}
        />
      </View>
      <AddRoomSheet open={adding} onClose={() => setAdding(false)} onAdded={onChange} />
    </View>
  );
}

/**
 * Adds a room by its kind, and asks for a name only when the kind doesn't tell it from the others.
 * What it is for can wait until they open it.
 */
export function AddRoomSheet({
  open,
  onClose,
  onAdded,
}: {
  open: boolean;
  onClose: () => void;
  onAdded: (roomId: Id) => void;
}) {
  const [kind, setKind] = useState<RoomKind | null>(null);
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const [shown, setShown] = useState(open);
  if (shown !== open) {
    setShown(open);
    setKind(null);
    setNaming(false);
    setName("");
  }
  const usual = kind ? roomWords.kinds[kind].name : "";
  const add = () => {
    if (!kind) return;
    const id = makeId(now(), randomUUID());
    const called = name.trim() || usual;
    void commit(addRoom(store.getData(), { id, kind, name: called, purpose: "" }, now()));
    say(words.added(called));
    onAdded(id);
    onClose();
  };
  const taken = () => activeRooms(store.getData()).some((r) => r.name === usual);
  const picked = () => (kind === "other" || taken() ? setNaming(true) : add());
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={naming ? roomWords.form.name.label : words.sheet}
      buttons={
        <Button label={words.add} needs={!kind && words.needs} onPress={naming ? add : picked} />
      }
    >
      {naming ? (
        <Field
          autoFocus
          label={roomWords.form.name.field}
          help={roomWords.form.name.help}
          placeholder={roomWords.form.name.placeholder}
          value={name}
          onChangeText={setName}
          onSubmitEditing={add}
          returnKeyType="done"
          maxLength={60}
        />
      ) : (
        <KindPicker value={kind} onChange={setKind} />
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.s + 2 },
});
