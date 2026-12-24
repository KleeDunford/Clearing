import { lessonWords } from "@clearing/content/learn";
import { roomInFocus, roomsToOffer } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Chips, Line, Lines } from "@/components";
import { store, useData } from "@/data";
import { ROOM_ART } from "@/screens/rooms/drawings";
import { gap } from "@/theme";
import { asText } from "../answers";
import type { PickProps } from "./pick";
import { Question } from "./reading";

/** The room to start with: the one they have, or one of theirs by name, or a kind to add. */
export function RoomPick({ block, value, told, onChange }: PickProps) {
  const data = useData();
  const room = roomInFocus(data);
  const [another, setAnother] = useState(false);
  // As it was when the card came up, so that a pick doesn't move the others.
  const [mine] = useState(() => roomsToOffer(store.getData()));

  if (told !== undefined && room && !another)
    return (
      <View style={styles.wrap}>
        <Question>{block.again ?? block.question}</Question>
        <Lines>
          <Line title={room.name} detail={room.purpose || undefined} spot={ROOM_ART[room.kind]} />
        </Lines>
        <Button
          kind="quiet"
          label={lessonWords.known.anotherRoom}
          onPress={() => setAnother(true)}
          style={styles.another}
        />
      </View>
    );

  const options = [
    ...mine.map(({ id, name }) => ({ value: id, label: name })),
    ...block.options.filter((o) => !mine.some((r) => r.kind === o.value)),
  ];
  const offered = (v?: string) => options.some((o) => o.value === v);
  const now = [asText(value), room?.id, room?.kind].find(offered);
  return (
    <View style={styles.wrap}>
      <Question>{block.question}</Question>
      <Chips
        single
        options={options}
        value={now ? [now] : []}
        onChange={(next) => onChange(next[0] ?? "")}
        label={block.question}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: gap.under },
  // Words alone, so they start where the other words do.
  another: { alignSelf: "flex-start", paddingHorizontal: 0 },
});
