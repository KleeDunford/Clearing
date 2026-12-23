import { kitWords } from "@clearing/content/kit";
import type { ReactNode } from "react";
import { Platform, View } from "react-native";
import { useGroupKeys } from "./roving";

/**
 * Goes round the bar with the tabs in a browser: a place that people can jump to, and one stop for
 * the Tab key. The arrows move along it. Enter or the space bar opens a tab.
 */
export function TabKeys({ children }: { children: ReactNode }) {
  const group = useGroupKeys();
  if (Platform.OS !== "web") return children;
  return (
    <View ref={group} role="navigation" accessibilityLabel={kitWords.mainPages}>
      {children}
    </View>
  );
}
