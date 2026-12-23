import { roomWords } from "@clearing/content/rooms";
import { activeRooms, archivedRooms, roomToRate } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { Button, Empty, RowCard, Screen } from "@/components";
import { useData, useToday } from "@/data";
import { SafetyRow } from "../safety/safety-row";
import { ArrangeRooms } from "./arrange-rooms";
import { PutAway } from "./put-away";
import { RoomRow } from "./room-row";

/** The rooms of the home, by what each is for (S9). */
export function RoomsScreen() {
  const data = useData();
  const today = useToday();
  const router = useRouter();
  const [arranging, setArranging] = useState(false);
  const rooms = activeRooms(data);
  const asking = roomToRate(data, today);

  if (arranging && rooms.length > 1)
    return <ArrangeRooms rooms={rooms} onDone={() => setArranging(false)} />;

  return (
    <Screen title={roomWords.title} lede={rooms.length ? roomWords.intro : undefined}>
      {rooms.length === 0 ? (
        <Empty art="window" title={roomWords.empty.title} body={roomWords.empty.body}>
          <Button label={roomWords.empty.button} onPress={() => router.push("/room/new")} />
        </Empty>
      ) : null}
      <SafetyRow />
      {asking ? (
        <RowCard
          tone="brandWash"
          icon="sun"
          title={roomWords.rate.prompt(asking.name).title}
          detail={roomWords.rate.prompt(asking.name).detail}
          onPress={() => router.push(`/room/${asking.id}?rate=rooms`)}
        />
      ) : null}
      {rooms.length ? (
        <>
          <View>
            {rooms.map((room, i) => (
              <RoomRow key={room.id} room={room} last={i === rooms.length - 1} />
            ))}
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
      ) : null}
      <PutAway rooms={archivedRooms(data)} />
    </Screen>
  );
}
