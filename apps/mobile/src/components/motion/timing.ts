/**
 * Clearing's movement: short, soft and one way. Things arrive and stay; nothing bounces, loops
 * or asks to be watched. With "less movement" on, things fade in place and nothing travels.
 * The curve is Dashwood's `enter`. Distances and times are ours, a little shorter.
 */
import { cubicBezier } from "react-native-reanimated";
import type { CSSAnimationProperties } from "react-native-reanimated";
import { motion } from "@/theme";

interface Arrival {
  /** Where it starts, in points from where it ends. */
  x?: number;
  y?: number;
  scale?: number;
  ms?: number;
  delay?: number;
}

/** A style that brings a view in once, when it is first shown. */
export function arrive(
  calm: boolean,
  { x = 0, y = 0, scale = 1, ms = motion.calm, delay = 0 }: Arrival,
): CSSAnimationProperties {
  const still = { opacity: 0 };
  return {
    animationName: {
      from: calm
        ? still
        : { opacity: 0, transform: [{ translateX: x }, { translateY: y }, { scale }] },
      to: calm
        ? { opacity: 1 }
        : { opacity: 1, transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }] },
    },
    animationDuration: calm ? motion.quick : ms,
    animationDelay: calm ? 0 : delay,
    animationTimingFunction: cubicBezier(0.23, 1, 0.32, 1),
    animationFillMode: "backwards",
  };
}
