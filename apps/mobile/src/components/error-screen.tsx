import { kitWords } from "@clearing/content/kit";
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
      <T as="title">{kitWords.broken.title}</T>
      <T>{kitWords.broken.body}</T>
      <Button label={kitWords.broken.button} onPress={() => void retry()} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, justifyContent: "center", padding: space.xl, gap: space.l },
});
