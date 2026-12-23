import { roomWords } from "@clearing/content/rooms";
import { latestRating, stepsInOrder } from "@clearing/core";
import type { Room } from "@clearing/core";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Icon, T, Tap } from "@/components";
import { Spot } from "@/components/art";
import { useData } from "@/data";
import { space, useTheme } from "@/theme";
import { ROOM_ART } from "./drawings";
import { Said } from "./said";

/** One room, as an entry in the notebook: what it is for, how it works now, and what is next. */
export function RoomRow({ room, last }: { room: Room; last?: boolean }) {
  const router = useRouter();
  const { color } = useTheme();
  const rating = latestRating(useData(), room.id);
  const use = rating && roomWords.card.use(rating.use);
  const step = stepsInOrder(room).find((s) => s.doneAt === null);
  const next = step && roomWords.card.next(step.text);
  return (
    <Tap
      onPress={() => router.push(`/room/${room.id}`)}
      accessibilityLabel={[room.name, room.purpose, use, next].filter(Boolean).join(". ")}
      style={[styles.row, !last && { borderBottomWidth: 1, borderBottomColor: color.line }]}
    >
      <Spot name={ROOM_ART[room.kind]} size={68} />
      <View style={styles.words}>
        {room.purpose ? (
          <T as="label" tone="inkSoft">
            {room.name}
          </T>
        ) : null}
        <T as="heading" accessibilityRole="text">
          {room.purpose || room.name}
        </T>
        {use ? <Said>{use}</Said> : null}
        {next ? (
          <T as="small" tone="inkSoft">
            {next}
          </T>
        ) : null}
      </View>
      <Icon name="chevron-right" color={color.inkQuiet} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.m, paddingVertical: space.l },
  words: { flex: 1, gap: space.xs },
});
