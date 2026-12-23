import type { ReactNode } from "react";
import Animated from "react-native-reanimated";
import { arrive } from "@/components/motion/timing";
import { useTheme } from "@/theme";

/**
 * Fades in after a while, once: the spring fills, and then somebody comes. Everything is there from
 * the start for a screen reader, and at once for someone who asked for less movement.
 */
export function Later({ at, children }: { at: number; children: ReactNode }) {
  const { calm } = useTheme();
  return (
    <Animated.View style={arrive(calm, { y: 8, ms: 700, delay: at })}>{children}</Animated.View>
  );
}
