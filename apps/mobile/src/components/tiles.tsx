import { useState } from "react";
import type { ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { chosenLook, Tick } from "./choice";
import { Tap } from "./pressable";
import { useGroupKeys } from "./roving";
import { T } from "./text";
import { radius, size, space, useTheme } from "@/theme";

/** Three side by side need about this much room at the regular text size. */
const ROOM = 330;

/** Pick one from a few, each with a small picture of what it does. `label` is read out. */
export function Tiles<V extends string>({
  label,
  options,
  value,
  onChange,
  picture,
}: {
  label: string;
  options: readonly { value: V; label: string }[];
  value: V;
  onChange: (value: V) => void;
  picture: (value: V) => ReactNode;
}) {
  const { color, textScale } = useTheme();
  // The width of a plain screen, until the real one is known.
  const [width, setWidth] = useState(Math.min(useWindowDimensions().width - 44, size.page));
  const across = width / textScale >= ROOM;
  const group = useGroupKeys();
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View
        ref={group}
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
        style={[styles.tiles, across && styles.across]}
      >
        {options.map((o) => {
          const on = o.value === value;
          return (
            <Tap
              key={o.value}
              onPress={() => onChange(o.value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              aria-checked={on}
              accessibilityLabel={o.label}
              style={[styles.tile, across ? styles.tall : styles.wide, chosenLook(color, on)]}
            >
              <View style={styles.picture}>{picture(o.value)}</View>
              <T as="label" center={across} style={!across && styles.grow}>
                {o.label}
              </T>
              {/* The room for the tick is always there, so nothing moves when it does. */}
              <View style={styles.tick}>{on && <Tick />}</View>
            </Tap>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tiles: { gap: space.s },
  across: { flexDirection: "row" },
  tile: { borderRadius: radius.field, alignItems: "center" },
  tall: {
    flex: 1,
    gap: space.s,
    paddingHorizontal: space.xs,
    paddingTop: space.m,
    paddingBottom: space.s,
  },
  wide: {
    flexDirection: "row",
    gap: space.m,
    paddingHorizontal: space.l,
    paddingVertical: space.s,
    minHeight: 60,
  },
  picture: { height: 40, minWidth: 44, alignItems: "center", justifyContent: "center" },
  grow: { flex: 1 },
  tick: { width: 24, height: 24 },
});
