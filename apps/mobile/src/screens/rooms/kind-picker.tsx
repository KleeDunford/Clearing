import { roomWords } from "@clearing/content/rooms";
import { ROOM_KINDS } from "@clearing/core";
import type { RoomKind } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { useGroupKeys } from "@/components";
import { space } from "@/theme";
import { ROOM_ART } from "./drawings";
import { RoomTile } from "./room-tile";

/** The rooms of a home, each with its drawing: two to a row on a phone, more on a wider page. */
export function KindPicker({
  value,
  onChange,
}: {
  value: RoomKind | null;
  onChange: (kind: RoomKind) => void;
}) {
  const group = useGroupKeys();
  return (
    <View
      ref={group}
      accessibilityRole="radiogroup"
      accessibilityLabel={roomWords.form.kind}
      style={styles.grid}
    >
      {ROOM_KINDS.map((kind) => (
        <RoomTile
          key={kind}
          name={roomWords.kinds[kind].name}
          art={ROOM_ART[kind]}
          on={kind === value}
          onPress={() => onChange(kind)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.s + 2 },
});
