import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Animated from "react-native-reanimated";
import { useTheme } from "@/theme";
import { arrive } from "./timing";

/**
 * Fades in and rises a little, once. Give neighbours an `index` (0, 1, 2 …) to have them follow
 * one another. For things that appear now and then, never for a list someone scrolls or a tab.
 */
export function Enter({
  children,
  index = 0,
  style,
}: {
  children: ReactNode;
  index?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { calm } = useTheme();
  return (
    <Animated.View style={[style, arrive(calm, { y: 10, delay: Math.min(index, 5) * 50 })]}>
      {children}
    </Animated.View>
  );
}
