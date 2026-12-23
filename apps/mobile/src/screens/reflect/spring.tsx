import { StyleSheet, View } from "react-native";
import Animated, { cubicBezier } from "react-native-reanimated";
import type { CSSAnimationProperties } from "react-native-reanimated";
import { Sketch } from "@/components/art";
import { useTheme } from "@/theme";
import { springStones, springWater } from "./drawings";

const SIZE = 210;
/** The drawing is wider than it is tall, so the empty top and bottom of the sheet are cut off. */
const [TOP, HEIGHT] = [0.2, 0.71];

/** The spring in the clearing, filling once. With less movement on, it is full from the start. */
export function Spring() {
  const { calm } = useTheme();
  return (
    <View style={styles.window} aria-hidden>
      <View style={styles.sheet}>
        <Sketch drawing={springStones} size={SIZE} />
        <Animated.View style={[StyleSheet.absoluteFill, styles.water, !calm && fills]}>
          <Sketch drawing={springWater} size={SIZE} />
        </Animated.View>
      </View>
    </View>
  );
}

/** From a little water in the middle, out to the stones. */
const fills: CSSAnimationProperties = {
  animationName: {
    from: { opacity: 0, transform: [{ scale: 0.35 }] },
    to: { opacity: 1, transform: [{ scale: 1 }] },
  },
  animationDuration: 1500,
  animationDelay: 450,
  animationTimingFunction: cubicBezier(0.3, 0.6, 0.3, 1),
  animationFillMode: "backwards",
};

const styles = StyleSheet.create({
  window: { width: SIZE, height: SIZE * HEIGHT, overflow: "hidden" },
  sheet: { width: SIZE, height: SIZE, top: -SIZE * TOP },
  water: { transformOrigin: "50% 66%" },
});
