import { roomWords } from "@clearing/content/rooms";
import { activeRooms, archivedRooms, stepsInOrder } from "@clearing/core";
import type { Room } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Columns, Empty, HelpLink, Line, LinkRow, List, Screen } from "@/components";
import { useData } from "@/data";
import { gap } from "@/theme";
import { SafetyRow } from "../safety/safety-row";
import { ArrangeRooms } from "./arrange-rooms";
import { ROOM_ART } from "./drawings";
import { PutAway } from "./put-away";

/** The rooms of the home, by what each is for (S9). */
export function RoomsScreen() {
  const data = useData();
  const router = useRouter();
  const [arranging, setArranging] = useState(false);
  const rooms = activeRooms(data);

  if (arranging && rooms.length > 1)
    return <ArrangeRooms rooms={rooms} onDone={() => setArranging(false)} />;

  return (
    <Screen title={roomWords.title} lede={rooms.length === 1 ? roomWords.intro : undefined} wide>
      {rooms.length === 0 ? (
        <Empty art="window" title={roomWords.empty.title} body={roomWords.empty.body}>
          <Button label={roomWords.empty.button} onPress={() => router.push("/room/new")} />
        </Empty>
      ) : (
        <List>
        </List>
      )}
      <SafetyRow />
      <PutAway rooms={archivedRooms(data)} />
    </Screen>
  );
}
