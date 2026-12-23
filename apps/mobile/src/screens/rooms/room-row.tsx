import { roomWords } from "@clearing/content/rooms";
import { latestRating, stepsInOrder } from "@clearing/core";
import type { Room } from "@clearing/core";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Icon, T, Tap } from "@/components";
import { Spot } from "@/components/art";
import { useData } from "@/data";
import { radius, space, useTheme } from "@/theme";
import { ROOM_ART } from "./drawings";
import { Said } from "./said";

/** One room, as an entry in the notebook: what it is for, how it works now, and what is next. */
export function RoomRow({
  room,
  asking,
  last,
}: {
  room: Room;
  /** This is the one room to ask about this week. */
  asking?: boolean;
  last?: boolean;
}) {
  const router = useRouter();
  const { color } = useTheme();
  const rating = latestRating(useData(), room.id);
  const use = rating && roomWords.card.use(rating.use);
  const step = stepsInOrder(room).find((s) => s.doneAt === null);
  const next = step && roomWords.card.next(step.text);
  const row = (
    <Tap
      onPress={() => router.push(`/room/${room.id}`)}
      accessibilityLabel={[room.name, room.purpose, use, next].filter(Boolean).join(". ")}
      style={styles.row}
    >
      <View style={styles.art}>
        <Spot name={ROOM_ART[room.kind]} size={ART} />
      </View>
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
      <View style={styles.arrow}>
        <Icon name="chevron-right" color={color.inkQuiet} />
      </View>
    </Tap>
  );
  return (
    <View style={!last && { borderBottomWidth: 1, borderBottomColor: color.line }}>
      {row}
      {asking ? (
        <Tap
          onPress={() => router.push(`/room/${room.id}?rate=rooms`)}
          accessibilityLabel={roomWords.rate.ask(room.name)}
          style={[styles.ask, { backgroundColor: color.brandWash }]}
        >
          <T as="label" tone="brand">
            {roomWords.rate.ask()}
          </T>
        </Tap>
      ) : null}
    </View>
  );
}

const ART = 68;
const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: space.m, paddingVertical: space.l },
  art: { paddingTop: 2 },
  arrow: { alignSelf: "center" },
  ask: {
    alignSelf: "flex-start",
    justifyContent: "center",
    marginLeft: ART + space.m,
    marginBottom: space.l,
    paddingHorizontal: space.l,
    paddingVertical: space.s,
    borderRadius: radius.pill,
  },
  words: { flex: 1, gap: space.xs },
});
