import { roomWords } from "@clearing/content/rooms";
import { activeRooms, archivedRooms, stepsInOrder } from "@clearing/core";
import type { Room } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { Button, Columns, Empty, HelpCorner, Line, Screen } from "@/components";
import { useData } from "@/data";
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
    <Screen
      title={roomWords.title}
      lede={rooms.length === 1 ? roomWords.intro : undefined}
      end={<HelpCorner />}
      wide
    >
      {rooms.length === 0 ? (
        <>
          <Empty art="window" title={roomWords.empty.title} body={roomWords.empty.body}>
            <Button label={roomWords.empty.button} onPress={() => router.push("/room/new")} />
          </Empty>
          <SafetyRow />
        </>
      ) : (
        <>
          <View>
            <SafetyRow />
            <View role="list" accessibilityLabel={roomWords.title}>
              <Columns flow>
                {rooms.map((room) => (
                  <Line
                    key={room.id}
                    spot={ROOM_ART[room.kind]}
                    title={room.name}
                    detail={about(room)}
                    onPress={() => router.push(`/room/${room.id}`)}
                  />
                ))}
              </Columns>
            </View>
          </View>
          <Button
            kind="secondary"
            icon="plus"
            label={roomWords.add}
            onPress={() => router.push("/room/new")}
          />
          {rooms.length > 1 ? (
            <Button
              kind="quiet"
              label={roomWords.order.button}
              onPress={() => setArranging(true)}
            />
          ) : null}
        </>
      )}
      <PutAway rooms={archivedRooms(data)} />
    </Screen>
  );
}

/** What it is for, and the first step that waits there. */
function about(room: Room): string {
  const next = stepsInOrder(room).find((s) => s.doneAt === null);
  return [room.purpose, next && roomWords.card.next(next.text)].filter(Boolean).join("\n");
}
