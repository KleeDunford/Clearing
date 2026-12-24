import { patternWords } from "@clearing/content/patterns";
import { roomWords } from "@clearing/content/rooms";
import type { RoomThenNow, RoomUse } from "@clearing/core";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Icon, List, T, Tap } from "@/components";
import { useData } from "@/data";
import { space, useTheme } from "@/theme";
import { ByHand } from "./by-hand";
import { useWordScale } from "./chart";

const { pen, said } = patternWords;

/** Each room with what they said about it the first time and the last time. It leads to the room. */
export function ThenNow({ rooms }: { rooms: readonly RoomThenNow[] }) {
  const { color } = useTheme();
  const names = useData().rooms;
  const router = useRouter();
  return (
    <List>
      {rooms.map(({ roomId, from, to }, i) => {
        const name = names[roomId]?.name ?? "";
        const [then, now] = [from, to].map((use) => roomWords.card.use(use)) as [string, string];
        return (
          <Tap
            key={roomId}
            onPress={() => router.push(`/room/${roomId}`)}
            accessibilityLabel={
              from === to
                ? `${name}. ${said.same(now)}`
                : `${name}. ${said.then(then)} ${said.now(now)}`
            }
            style={[styles.room, i > 0 && { borderTopWidth: 1, borderTopColor: color.line }]}
          >
            <View style={styles.words}>
              <T as="strong">{name}</T>
              <Said when={pen.then} use={from} />
              <Said when={pen.now} use={to} now />
            </View>
            <Icon name="chevron-right" color={color.brand} />
          </Tap>
        );
      })}
    </List>
  );
}

/** The word in the margin by hand, and their answer as it stands on the question. */
function Said({ when, use, now }: { when: string; use: RoomUse; now?: boolean }) {
  const scale = useWordScale();
  return (
    <View style={styles.said}>
      <View style={{ width: 40 * scale }}>
        <ByHand strong={now}>{when}</ByHand>
      </View>
      <T as="small" tone={now ? "ink" : "inkSoft"} style={styles.answer}>
        {roomWords.card.use(use)}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  room: { flexDirection: "row", alignItems: "center", gap: space.m, paddingVertical: space.m },
  words: { flex: 1, gap: 2 },
  said: { flexDirection: "row", alignItems: "baseline", gap: space.s },
  answer: { flex: 1 },
});
