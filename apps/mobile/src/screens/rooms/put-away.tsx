import { roomWords } from "@clearing/content/rooms";
import { archiveRoom } from "@clearing/core";
import type { Room } from "@clearing/core";
import { Button, More } from "@/components";
import { commit, store } from "@/data";
import { now } from "@/services/clock";

/** Rooms that have been put away, folded at the end of the list. */
export function PutAway({ rooms }: { rooms: readonly Room[] }) {
  if (!rooms.length) return null;
  return (
    <More label={roomWords.archive.list}>
      {rooms.map((room) => (
        <Button
          key={room.id}
          kind="secondary"
          label={roomWords.archive.restoreNamed(room.name)}
          onPress={() => commit(archiveRoom(store.getData(), room.id, false, now()))}
        />
      ))}
    </More>
  );
}
