import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { OnPaper, space, useTheme } from "@/theme";

/**
 * A piece of paper stuck to the page with a strip of tape, a little crooked: a label, a memory, a
 * line someone wrote. It stays cream with dark ink at night, and so does everything on it.
 */
export function Taped({
  children,
  tilt = -1,
  style,
}: {
  children: ReactNode;
  /** In degrees. Neighbours lean different ways. */
  tilt?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { isDark } = useTheme();
  return (
    <OnPaper value>
      <Sheet tilt={tilt} shadow={isDark ? "rgba(0,0,0,0.35)" : "rgba(11,24,21,0.10)"} style={style}>
        {children}
      </Sheet>
    </OnPaper>
  );
}

function Sheet({
  children,
  tilt,
  shadow,
  style,
}: {
  children: ReactNode;
  tilt: number;
  shadow: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { color } = useTheme();
  return (
    <View style={[styles.wrap, { transform: [{ rotate: `${tilt}deg` }] }]}>
      <View
        style={[
          styles.paper,
          {
            backgroundColor: color.card,
            borderColor: color.line,
            boxShadow: `0 2px 8px ${shadow}`,
          },
          style,
        ]}
      >
        {children}
      </View>
      <View
        style={[
          styles.tape,
          { backgroundColor: color.goldWash, transform: [{ rotate: `${-2 * tilt - 1}deg` }] },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // A note, not a banner: on a wide page it keeps the width of a piece of paper.
  wrap: { width: "100%", maxWidth: 440, marginTop: space.m, paddingHorizontal: space.xs },
  paper: { borderRadius: 4, borderWidth: 1, padding: space.s + 2 },
  tape: {
    position: "absolute",
    top: -11,
    alignSelf: "center",
    width: 92,
    height: 24,
    opacity: 0.85,
    pointerEvents: "none",
  },
});
