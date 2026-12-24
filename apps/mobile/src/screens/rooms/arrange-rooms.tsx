import { roomWords } from "@clearing/content/rooms";
import { reorderRooms } from "@clearing/core";
import type { Id, Room } from "@clearing/core";
import { useState } from "react";
import { Button, List, Mover, say, Screen } from "@/components";
import { useChanged } from "@/components/steady";
import { commit, store } from "@/data";
import { now } from "@/services/clock";
import { usePhoneBack } from "./leave";

/** The rooms with an arrow up and an arrow down each. Every move is saved as it is made. */
export function ArrangeRooms({ rooms, onDone }: { rooms: readonly Room[]; onDone: () => void }) {
  const words = roomWords.order;
  const [moved, setMoved] = useState<Id | null>(null);
  const ids = rooms.map((r) => r.id);
  // The second half of a double tap would move the room that has just come under the finger.
  useChanged(ids.join());
  usePhoneBack(true, onDone);

  const move = (at: number, by: 1 | -1) => () => {
    const { id, name } = rooms[at]!;
    const order = ids.filter((other) => other !== id);
    order.splice(at + by, 0, id);
    void commit(reorderRooms(store.getData(), order, now()));
    setMoved(id);
    say(words.moved(name, at + by + 1, rooms.length));
  };

  return (
    <Screen
      title={words.button}
      lede={words.help}
      back={onDone}
      footer={<Button label={words.done} onPress={onDone} />}
    >
      <List>
        {rooms.map((room, at) => (
          <Mover
            key={room.id}
            name={room.name}
            up={words.up(room.name)}
            down={words.down(room.name)}
            onUp={at > 0 ? move(at, -1) : undefined}
            onDown={at < rooms.length - 1 ? move(at, 1) : undefined}
            here={room.id === moved}
          />
        ))}
      </List>
    </Screen>
  );
}
