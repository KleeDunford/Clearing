import { roomWords } from "@clearing/content/rooms";
import { editRoom } from "@clearing/core";
import type { Room } from "@clearing/core";
import { Button, LeftHere, Screen } from "@/components";
import { store, useDraft } from "@/data";
import { now } from "@/services/clock";
import { useLeave } from "./leave";
import { PurposePicker } from "./purpose-picker";

const words = roomWords.form.purpose;

/** /room/<id>?edit=purpose: what a new room is for, and nothing else. */
export function Purpose({ room }: { room: Room }) {
  const leave = useLeave(`/room/${room.id}`);
  const [purpose, setPurpose, draft] = useDraft(`room:${room.id}:purpose`, room.purpose);
  const save = () => {
    void draft.save(editRoom(store.getData(), room.id, { purpose }, now()));
    leave();
  };
  return (
    <Screen
      title={words.title}
      lede={room.name}
      back={leave}
      footer={
        <Button
          label={roomWords.room.savePurpose}
          needs={!purpose.trim() && words.pick}
          onPress={save}
        />
      }
    >
      <LeftHere draft={draft} />
      <PurposePicker kind={room.kind} value={purpose} onChange={setPurpose} />
    </Screen>
  );
}
