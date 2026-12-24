import { StyleSheet, View } from "react-native";
import { chosenLook, Icon, T, Tap, Tick } from "@/components";
import { Spot } from "@/components/art";
import type { SpotName } from "@/components/art";
import { useCurrent } from "@/components/current";
import { radius, space, useTheme, useWide } from "@/theme";

/** A room to pick, or with `adds` the way to one that isn't here yet. */
export function RoomTile({
  name,
  art,
  on = false,
  adds,
  onPress,
}: {
  name: string;
  art?: SpotName;
  on?: boolean;
  adds?: boolean;
  onPress: () => void;
}) {
  const { color } = useTheme();
  const { wide } = useWide();
  // A sheet opens where the rooms are, also while none is picked.
  const { ref, onLayout } = useCurrent(on || !!adds);
  return (
    <Tap
      ref={ref}
      onLayout={onLayout}
      onPress={onPress}
      accessibilityRole={adds ? "button" : "radio"}
      accessibilityState={adds ? undefined : { checked: on }}
      aria-checked={adds ? undefined : on}
      accessibilityLabel={name}
      style={[
        styles.tile,
        { flexBasis: wide ? "30%" : "45%" },
        chosenLook(color, on),
        adds && { backgroundColor: color.page, borderStyle: "dashed" },
      ]}
    >
      <View style={styles.art}>
        {art ? <Spot name={art} size={56} /> : <Icon name="plus" color={color.brand} />}
      </View>
      <T as="label" center style={styles.name}>
        {name}
        {/* With something after it, "room" may stand on a line by itself: a tile can be that narrow. */}
        {""}
      </T>
      {on ? (
        <View style={styles.tick}>
          <Tick size={26} />
        </View>
      ) : null}
    </Tap>
  );
}

const styles = StyleSheet.create({
  tile: {
    flexGrow: 1,
    minHeight: 108,
    borderRadius: radius.field,
    padding: space.s,
    gap: space.xs,
    alignItems: "center",
    justifyContent: "center",
  },
  art: { height: 56, justifyContent: "center" },
  // As wide as the tile and no wider, so a long name goes on to a second line inside it.
  name: { alignSelf: "stretch" },
  tick: { position: "absolute", top: space.s, right: space.s },
});
