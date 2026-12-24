import { roomWords } from "@clearing/content/rooms";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Button, Empty, Screen } from "@/components";
import { useData } from "@/data";
import { EditRoom } from "./edit-room";
import { NewRoom } from "./new-room";
import { Purpose } from "./purpose";
import { RateRoom } from "./rate-room";
import { RoomPage } from "./room-page";

/**
 * /room/new, /room/<id>, and the pages that belong to a room: ?edit=1, ?edit=purpose and ?rate=.
 * They are pages of their own, so the phone's back button and a browser's lead back to the room.
 */
export function RoomScreen({ id }: { id: string }) {
  const room = useData().rooms[id];
  const { edit, rate } = useLocalSearchParams<{ edit?: string; rate?: string }>();
  if (id === "new") return <NewRoom />;
  if (!room) return <MissingRoom />;
  if (rate) return <RateRoom room={room} fromRoom={rate === "room"} />;
  if (edit === "purpose") return <Purpose room={room} />;
  if (edit) return <EditRoom room={room} />;
  return <RoomPage room={room} />;
}

function MissingRoom() {
  const router = useRouter();
  const { title, body, button } = roomWords.room.missing;
  return (
    <Screen title={title} back backTo="/rooms">
      <Empty art="path" body={body}>
        <Button label={button} onPress={() => router.dismissTo("/rooms")} />
      </Empty>
    </Screen>
  );
}
