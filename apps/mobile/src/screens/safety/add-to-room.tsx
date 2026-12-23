import { safetyWords as words } from "@clearing/content/safety";
import { activeRooms, addStep, applyChanges, makeId, safetyStepsLeft } from "@clearing/core";
import type { Change, Id, Room, RoomKind, SafetyItem } from "@clearing/core";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import { Button, Group, Groups, say, Sheet, TickList } from "@/components";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { RoomPicker } from "../rooms/room-picker";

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
export function AddToRoomSheet({ item, open, onClose }: Props) {
  const rooms = activeRooms(useData());
  const [fixes, setFixes] = useState<string[]>([]);
  const [roomId, setRoomId] = useState<Id | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [shown, setShown] = useState(false);
  if (shown !== open) {
    setShown(open);
    const left = safetyStepsLeft(store.getData(), item, stepsLeft(rooms, words.items[item].fixes));
    setFixes([...left]);
    setPicked(left.slice(0, 1));
    setRoomId(rooms.find((r) => r.kind === LIKELY[item])?.id ?? null);
  }
  const room = rooms.find((r) => r.id === roomId);

  const save = () => {
    if (!room) return;
    const at = now();
    const data = store.getData();
    const changes = fixes
      .filter((f) => picked.includes(f))
      .reduce<Change[]>((done, text) => {
        const step = { id: makeId(at, randomUUID()), text, safety: true };
        return [...done, ...addStep(applyChanges(data, done), room.id, step, at)];
      }, []);
    void commit(changes);
    say(words.addToRoom.added(room.name));
    onClose();
  };

  const { title, needs } = words.addToRoom;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      buttons={
        <Button
          label={words.addToRoom.save(room?.name ?? "")}
          needs={(!room || !picked.length) && needs}
          onPress={save}
        />
      }
    >
      <Groups>
        <Group label={words.addToRoom.room}>
          <RoomPicker value={roomId} onChange={setRoomId} />
        </Group>
        <Group label={words.addToRoom.steps}>
          <TickList
            label={words.addToRoom.steps}
            options={fixes.map((fix) => ({ value: fix, label: fix }))}
            value={picked}
            onChange={setPicked}
          />
        </Group>
      </Groups>
    </Sheet>
  );
}
