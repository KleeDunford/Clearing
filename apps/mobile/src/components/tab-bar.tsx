import { kitWords } from "@clearing/content/kit";
import { BottomTabBar } from "expo-router/js-tabs";
import type { ComponentProps } from "react";
import { Platform, StyleSheet, View } from "react-native";
import type { ViewStyle } from "react-native";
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
    <View
      ref={group}
      role="navigation"
      accessibilityLabel={kitWords.mainPages}
      style={styles.round}
    >
      {bar}
    </View>
  );
}

const styles = StyleSheet.create({
  // The bar fills this both ways, across the bottom of a phone or down the side of a wide screen.
  round: { display: "grid", alignContent: "stretch" } as object as ViewStyle,
});
