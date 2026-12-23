import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { space, useTheme } from "@/theme";

/** A piece of paper stuck to the page with a strip of tape, a little crooked. */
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
  const { color, isDark } = useTheme();
  return (
    <View style={[styles.wrap, { transform: [{ rotate: `${tilt}deg` }] }]}>
      <View
        style={[
          styles.paper,
          {
            backgroundColor: color.card,
            borderColor: color.line,
            boxShadow: `0 2px 8px ${isDark ? "rgba(0,0,0,0.25)" : "rgba(11,24,21,0.10)"}`,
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
  wrap: { marginTop: space.m, marginHorizontal: space.xs },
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
