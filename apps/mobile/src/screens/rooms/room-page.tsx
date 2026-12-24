import { roomWords } from "@clearing/content/rooms";
import { archiveRoom, latestRating } from "@clearing/core";
import type { Room } from "@clearing/core";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import {
  Button,
  Columns,
  Heading,
  Line,
  Lines,
  Notice,
  Screen,
  Sections,
  T,
  Written,
} from "@/components";
import { Spot } from "@/components/art";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { gap, useDrawing } from "@/theme";
import { useDay } from "./dates";
import { ROOM_ART } from "./drawings";
import { SortingHere, WrittenHere } from "./kept-here";
import { useRoomTitle } from "./page-title";
import { Steps } from "./steps";

/**
 * One room: its name, what it is for, the next small step, and what they did and wrote here. What it
 * is for comes first, so a room without that has one main button, and no list of steps yet.
 */
export function RoomPage({ room }: { room: Room }) {
  const router = useRouter();
  const words = roomWords.room;
  const day = useDay();
  const { spot } = useDrawing();
  const last = latestRating(useData(), room.id);
  const edit = () => router.push(`/room/${room.id}?edit=1`);
  return (
    <Screen pageTitle={useRoomTitle(room)} back backTo="/rooms" wide>
      <View style={styles.head}>
        <Spot name={ROOM_ART[room.kind]} size={spot} trim />
        <Heading title={room.name} />
        {room.purpose ? (
          <Written>{room.purpose}</Written>
        ) : (
          <Button
            label={words.noPurpose}
            onPress={() => router.push(`/room/${room.id}?edit=purpose`)}
          />
        )}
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

      <Columns>
        {room.purpose || room.steps.length ? <Steps room={room} main={!!room.purpose} /> : null}
        <Sections>
          <Lines>
            {/* The question is about what it's for. */}
            {room.purpose || last ? (
              <Line
                title={words.history}
                detail={last ? words.use(last.use, day(last.journalDate)) : words.rate}
                onPress={() => router.push(`/room/${room.id}?rate=room`)}
              />
            ) : null}
            <SortingHere room={room} />
          </Lines>
          <WrittenHere room={room} />
          <Button kind="quiet" icon="edit-2" label={roomWords.edit.title} onPress={edit} />
        </Sections>
      </Columns>
    </Screen>
  );
}

const styles = StyleSheet.create({ head: { gap: gap.under } });
