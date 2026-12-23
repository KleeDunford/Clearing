import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { useTheme } from "@/theme";
import { sunlight } from "../art/mark-shapes";
import { arrive } from "./timing";

/**
 * The quiet end of something: a drawing comes to rest, and the ground under it warms with sun,
 * the same patch of light as in the mark. The same for a slip as for anything else.
 */
export function Settle({ children }: { children: ReactNode }) {
  const { color, calm } = useTheme();
  return (
    <View style={styles.wrap}>
      <Animated.View style={[styles.light, arrive(calm, { scale: 0.9, ms: 900, delay: 260 })]}>
        <Svg width="100%" height="100%" viewBox="326 752 378 120" aria-hidden>
          <Path d={sunlight} fill={color.goldWash} />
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
  light: { position: "absolute", bottom: 0, width: "124%", aspectRatio: 378 / 120 },
});
