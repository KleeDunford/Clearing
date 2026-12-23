import { roomWords } from "@clearing/content/rooms";
import { archiveRoom, latestRating } from "@clearing/core";
import type { Room } from "@clearing/core";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button, Notice, Screen, T } from "@/components";
import { Spot } from "@/components/art";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { space } from "@/theme";
import { ROOM_ART } from "./drawings";
import { Ratings } from "./ratings";
import { Said } from "./said";
import { Steps } from "./steps";

/** One room: what it is for, the next small steps, and how it has been working. */
export function RoomPage({ room }: { room: Room }) {
  const router = useRouter();
  const rating = latestRating(useData(), room.id);
  const words = roomWords.room;
  const edit = () => router.push(`/room/${room.id}?edit=1`);
  return (
    <Screen
      back
      backTo="/rooms"
      action={{ icon: "edit-2", label: roomWords.edit.title, onPress: edit }}
    >
      <View style={styles.head}>
        <View style={styles.name}>
          <Spot name={ROOM_ART[room.kind]} size={84} />
          {room.purpose ? (
            <T as="strong" tone="inkSoft" style={styles.nameText}>
              {room.name}
            </T>
          ) : null}
        </View>
        <T as="title">{room.purpose || room.name}</T>
        {rating ? <Said>{roomWords.card.use(rating.use)}</Said> : null}
        {room.purpose ? null : <Button kind="secondary" label={words.noPurpose} onPress={edit} />}
      </View>

      {room.archived ? (
        <Notice icon="archive">
          <T>{roomWords.archive.away}</T>
          <Button
            kind="secondary"
            label={roomWords.archive.restore}
            onPress={() => commit(archiveRoom(store.getData(), room.id, false, now()))}
          />
        </Notice>
      ) : null}

      <Steps room={room} />
      <Button
        kind="quiet"
        icon="layers"
        label={words.sort}
        onPress={() => router.push(`/sort?roomId=${room.id}`)}
      />
      <Ratings room={room} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: space.s },
  name: { flexDirection: "row", alignItems: "flex-end", gap: space.m },
  nameText: { flex: 1, paddingBottom: space.s },
});
