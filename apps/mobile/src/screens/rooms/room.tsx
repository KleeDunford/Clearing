import { Screen, T } from "@/components";

export function RoomScreen({ id }: { id: string }) {
  return (
    <Screen title="Room" back>
      <T>{id}</T>
    </Screen>
  );
}
