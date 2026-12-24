import { useLocalSearchParams } from "expo-router";
import { RoomScreen } from "@/screens/rooms/room";

export default function RoomIdRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RoomScreen id={id} />;
}
