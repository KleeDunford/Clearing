import type { ErrorBoundaryProps } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button } from "./button";
import { T } from "./text";
import { space, useTheme } from "@/theme";

/** Shown if a screen crashes. Saved data is on the device and is not touched. */
export function ErrorScreen({ retry }: ErrorBoundaryProps) {
  const { color } = useTheme();
  return (
    <View style={[styles.page, { backgroundColor: color.page }]}>
      <T as="title">Something went wrong on this screen</T>
      <T>
        What you saved is still on this device. Try again, and if it keeps happening, close the app
        and open it.
      </T>
      <Button label="Try again" onPress={() => void retry()} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, justifyContent: "center", padding: space.xl, gap: space.l },
});
