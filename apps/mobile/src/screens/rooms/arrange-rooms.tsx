import { roomWords } from "@clearing/content/rooms";
import { reorderRooms } from "@clearing/core";
import type { Room } from "@clearing/core";
import { useEffect, useState } from "react";
import { BackHandler } from "react-native";
import { Button, ChoiceList, Screen, T } from "@/components";
import { commit, store } from "@/data";
import { now } from "@/services/clock";

/**
 * Pick a room, then move it with two big buttons that stay put. Nothing to drag, and moving a room
 * three places is three taps in the same spot. Every move is saved as it is made.
 */
export function ArrangeRooms({ rooms, onDone }: { rooms: readonly Room[]; onDone: () => void }) {
  const [picked, setPicked] = useState(rooms[0]!.id);
  const [said, setSaid] = useState("");
  const at = Math.max(
    0,
    rooms.findIndex((r) => r.id === picked),
  );
  const room = rooms[at]!;

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      onDone();
      return true;
    });
    return () => sub.remove();
  }, [onDone]);

  const move = (by: 1 | -1) => {
    const ids = rooms.map((r) => r.id);
    ids.splice(at, 1);
    ids.splice(at + by, 0, room.id);
    void commit(reorderRooms(store.getData(), ids, now()));
    setSaid(roomWords.order.moved(room.name, at + by + 1, rooms.length));
  };

  return (
    <Screen
      title={roomWords.order.button}
      lede={roomWords.order.help}
      back={onDone}
      footer={
        <>
          <Button
            kind="secondary"
            icon="arrow-up"
            label={roomWords.order.up(room.name)}
            disabled={at === 0}
            onPress={() => move(-1)}
          />
          <Button
            kind="secondary"
            icon="arrow-down"
            label={roomWords.order.down(room.name)}
            disabled={at === rooms.length - 1}
            onPress={() => move(1)}
          />
          <Button label={roomWords.order.done} onPress={onDone} />
        </>
      }
    >
      <ChoiceList
        label={roomWords.order.help}
        options={rooms.map((r) => ({ value: r.id, label: r.name }))}
        value={room.id}
        onChange={setPicked}
      />
      <T as="small" tone="inkSoft" accessibilityLiveRegion="polite">
        {said}
      </T>
    </Screen>
  );
}
