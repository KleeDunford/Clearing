import { kitWords } from "@clearing/content/kit";
import { BottomTabBar } from "expo-router/js-tabs";
import type { ComponentProps } from "react";
import { Platform, View } from "react-native";
import { useGroupKeys } from "./roving";

/**
 * The bar with the tabs. In a browser it is a place that people can jump to, and one stop for the
 * Tab key. The arrows move along it. Enter or the space bar opens a tab.
 */
export function TabBar(props: ComponentProps<typeof BottomTabBar>) {
  const group = useGroupKeys();
  const bar = <BottomTabBar {...props} />;
  if (Platform.OS !== "web") return bar;
  return (
    <View ref={group} role="navigation" accessibilityLabel={kitWords.mainPages}>
      {bar}
    </View>
  );
}
