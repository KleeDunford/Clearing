import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { useTheme } from "@/theme";
import { brush, oval } from "../art/ink";
import { arrive } from "./timing";

// A patch of sun on the ground, as in the mark, laid with the same brush as the drawings.
const SUN = oval(100, 32, 92, 25);
const WASHES = [brush(SUN, 1.5, 5), brush(SUN, 3, 12)] as const;

/**
 * The quiet end of something: a drawing comes to rest, and the ground under it warms with sun.
 * The same for a slip as for anything else.
 */
export function Settle({ children }: { children: ReactNode }) {
  const { color, calm } = useTheme();
  return (
    <View style={styles.wrap}>
      <Animated.View style={[styles.light, arrive(calm, { scale: 0.9, ms: 900, delay: 260 })]}>
        <Svg width="100%" height="100%" viewBox="0 0 200 64" aria-hidden>
          <Path d={WASHES[0]} fill={color.goldWash} />
          <Path d={WASHES[1]} fill={color.goldWash} opacity={0.6} />
        </Svg>
      </Animated.View>
      <Animated.View style={arrive(calm, { y: -10, scale: 0.97, ms: 640 })}>
        {children}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: "center", alignItems: "center", paddingBottom: 10 },
  light: { position: "absolute", bottom: 0, width: "124%", aspectRatio: 200 / 64 },
});
