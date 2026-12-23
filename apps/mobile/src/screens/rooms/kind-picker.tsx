import { roomWords } from "@clearing/content/rooms";
import { ROOM_KINDS } from "@clearing/core";
import type { RoomKind } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { T, Tap } from "@/components";
import { Spot } from "@/components/art";
import { radius, space, useTheme } from "@/theme";
import { ROOM_ART } from "./drawings";

/** The rooms of a home, two to a row, each with its drawing. */
export function KindPicker({
  value,
  onChange,
}: {
  value: RoomKind | null;
  onChange: (kind: RoomKind) => void;
}) {
  const { color } = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={roomWords.form.kind}
      style={styles.grid}
    >
      {ROOM_KINDS.map((kind) => {
        const on = kind === value;
        return (
          <Tap
            key={kind}
            onPress={() => onChange(kind)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            aria-checked={on}
            accessibilityLabel={roomWords.kinds[kind].name}
            style={[
              styles.tile,
              {
                backgroundColor: on ? color.brandWash : color.card,
                borderColor: on ? color.brand : color.lineStrong,
                borderWidth: on ? 3 : 1.5,
              },
            ]}
          >
            <Spot name={ROOM_ART[kind]} size={56} />
            <T as="label" center>
              {roomWords.kinds[kind].name}
            </T>
          </Tap>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.s + 2 },
  tile: {
    flexGrow: 1,
    flexBasis: "45%",
    minHeight: 104,
    borderRadius: radius.field,
    padding: space.s,
    gap: space.xs,
    alignItems: "center",
    justifyContent: "center",
  },
});
