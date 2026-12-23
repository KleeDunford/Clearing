import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { motion, radius, size, space, useTheme } from "@/theme";
import { Icon } from "./icon";
import { Tap } from "./pressable";
import { T } from "./text";

export interface MoverProps {
  name: string;
  /** Read aloud for the arrows: "Move up: Kitchen". */
  up: string;
  down: string;
  /** Leave out where there is no place further up, or down. */
  onUp?: () => void;
  onDown?: () => void;
  /** The one that was moved last, so that it can be found again. */
  here?: boolean;
}

/**
 * One line of a list in an order they choose: its name, and an arrow up and one down. The only way
 * to change an order in the app. Nothing to drag, and every press is saved. Say the new place with
 * say(), and put `useChanged` on the order: a second tap would move what has come under the finger.
 */
export function Mover({ name, up, down, onUp, onDown, here }: MoverProps) {
  const { color, calm } = useTheme();
  return (
    <View style={styles.row}>
      <Animated.View
        style={[
          styles.here,
          {
            backgroundColor: here ? color.brandWash : "transparent",
            transitionProperty: ["backgroundColor"],
            transitionDuration: calm ? 0 : motion.calm,
          },
        ]}
      />
      <T as="strong" style={styles.name}>
        {name}
      </T>
      <Arrow icon="arrow-up" label={up} onPress={onUp} />
      <Arrow icon="arrow-down" label={down} onPress={onDown} />
    </View>
  );
}

function Arrow({
  icon,
  label,
  onPress,
}: {
  icon: "arrow-up" | "arrow-down";
  label: string;
  onPress?: () => void;
}) {
  const { color } = useTheme();
  return (
    <Tap
      onPress={() => onPress?.()}
      disabled={!onPress}
      accessibilityLabel={label}
      style={[styles.arrow, { backgroundColor: color.card, borderColor: color.lineStrong }]}
    >
      <Icon name={icon} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.s + 2,
    paddingVertical: space.s,
    minHeight: 64,
  },
  here: {
    position: "absolute",
    top: 1,
    bottom: 1,
    left: -space.m,
    right: -space.m,
    borderRadius: radius.field,
    pointerEvents: "none",
  },
  name: { flex: 1 },
  arrow: {
    width: size.target,
    height: size.target,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
});
