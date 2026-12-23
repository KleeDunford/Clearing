import { roomWords } from "@clearing/content/rooms";
import { reorderRooms } from "@clearing/core";
import type { Room } from "@clearing/core";
import { useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import type { ScrollViewInstance } from "react-native";
import { Button, ChoiceList, Screen, T } from "@/components";
import { commit, store } from "@/data";
import { now } from "@/services/clock";
import { space, useTheme } from "@/theme";
import { usePhoneBack } from "./leave";

/**
 * Pick a room, then move it with two big buttons that stay put. Nothing to drag, and moving a room
 * three places is three taps in the same spot. Every move is saved as it is made.
 */
export function ArrangeRooms({ rooms, onDone }: { rooms: readonly Room[]; onDone: () => void }) {
  const words = roomWords.order;
  const { calm } = useTheme();
  const [picked, setPicked] = useState(rooms[0]!.id);
  const [said, setSaid] = useState("");
  const scroller = useRef<ScrollViewInstance>(null);
  const [list, setList] = useState({ y: 0, height: 0 });
  const at = Math.max(
    0,
    rooms.findIndex((r) => r.id === picked),
  );
  const room = rooms[at]!;
  usePhoneBack(true, onDone);

  const move = (by: 1 | -1) => {
    const ids = rooms.map((r) => r.id);
    ids.splice(at, 1);
    ids.splice(at + by, 0, room.id);
    void commit(reorderRooms(store.getData(), ids, now()));
    setSaid(words.moved(room.name, at + by + 1, rooms.length));
    // Keeps the room that is moving in view, near the top of what is left above the buttons.
    const y = list.y + (list.height * (at + by)) / rooms.length - 90;
    scroller.current?.scrollTo({ y: Math.max(0, y), animated: !calm });
  };

  return (
    <Screen
      title={words.button}
      lede={words.help}
      back={onDone}
      scrollRef={scroller}
      footer={
        <>
          {said ? (
            <T as="small" tone="inkSoft" center accessibilityLiveRegion="polite">
              {said}
            </T>
          ) : null}
          <View style={styles.pair}>
            <Button
              kind="secondary"
              icon="arrow-up"
              label={words.up}
              hint={room.name}
              disabled={at === 0}
              onPress={() => move(-1)}
              style={styles.half}
            />
            <Button
              kind="secondary"
              icon="arrow-down"
              label={words.down}
              hint={room.name}
              disabled={at === rooms.length - 1}
              onPress={() => move(1)}
              style={styles.half}
            />
          </View>
          <Button label={words.done} onPress={onDone} />
        </>
      }
    >
      <View onLayout={(e) => setList(e.nativeEvent.layout)}>
        <ChoiceList
          label={words.help}
          options={rooms.map((r) => ({ value: r.id, label: r.name }))}
          value={room.id}
          onChange={(id) => {
            setPicked(id);
            setSaid("");
          }}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pair: { flexDirection: "row", gap: space.s },
  half: { flex: 1, paddingHorizontal: space.s },
});
