import { safetyWords } from "@clearing/content/safety";
import { activeRooms, addStep, applyChanges, makeId } from "@clearing/core";
import type { Change, Room, RoomKind, SafetyItem } from "@clearing/core";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import { View } from "react-native";
import { Button, Chips, Sheet, T } from "@/components";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { CheckList, CheckRow } from "../rooms/check-row";

/** The kind of room each thing is most likely about, to have it picked already. */
const LIKELY: Partial<Record<SafetyItem, RoomKind>> = {
  exits: "hall",
  paths: "bedroom",
  heaters: "living",
  stove: "kitchen",
  outlets: "living",
  stairs: "hall",
  water: "bathroom",
  bathroom: "bathroom",
  bed: "bedroom",
  housing: "office",
};

interface Props {
  item: SafetyItem;
  open: boolean;
  onClose: () => void;
}

/** The first steps that aren't waiting in one of these rooms. */
export const stepsLeft = (rooms: readonly Room[], fixes: readonly string[]) =>
  fixes.filter(
    (fix) => !rooms.some((r) => r.steps.some((s) => s.doneAt === null && s.text === fix)),
  );

/** Puts some of the first steps on a room's own list, so they come up where the work is. */
export function AddToRoomSheet(props: Props) {
  return (
    <Sheet open={props.open} onClose={props.onClose} title={safetyWords.addToRoom.title}>
      <AddToRoom {...props} />
    </Sheet>
  );
}

function AddToRoom({ item, onClose }: Props) {
  const words = safetyWords.addToRoom;
  const rooms = activeRooms(useData());
  const [fixes] = useState(() => stepsLeft(rooms, safetyWords.items[item].fixes));
  const [roomId, setRoomId] = useState(
    () => (rooms.find((r) => r.kind === LIKELY[item]) ?? rooms[0])?.id ?? null,
  );
  const [picked, setPicked] = useState<string[]>(() => fixes.slice(0, 1));
  const room = rooms.find((r) => r.id === roomId);

  const save = () => {
    if (!room) return;
    const at = now();
    const data = store.getData();
    const changes = fixes
      .filter((f) => picked.includes(f))
      .reduce<Change[]>(
        (done, text) => [
          ...done,
          ...addStep(
            applyChanges(data, done),
            room.id,
            { id: makeId(at, randomUUID()), text, safety: true },
            at,
          ),
        ],
        [],
      );
    void commit(changes);
    onClose();
  };

  return (
    <>
      {rooms.length > 1 ? (
        <>
          <T as="label">{words.room}</T>
          <Chips
            single
            label={words.room}
            options={rooms.map((r) => ({ value: r.id, label: r.name }))}
            value={roomId ? [roomId] : []}
            onChange={([id]) => id && setRoomId(id)}
          />
        </>
      ) : null}
      <View>
        <T as="label">{words.steps}</T>
        <CheckList label={words.steps}>
          {fixes.map((fix, i) => (
            <CheckRow
              key={fix}
              on={picked.includes(fix)}
              label={fix}
              last={i === fixes.length - 1}
              onChange={(on) => setPicked(on ? [...picked, fix] : picked.filter((f) => f !== fix))}
            />
          ))}
        </CheckList>
      </View>
      <Button
        label={words.save(room?.name ?? "")}
        disabled={!room || !picked.length}
        onPress={save}
      />
    </>
  );
}
