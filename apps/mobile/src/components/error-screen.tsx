import { kitWords } from "@clearing/content/kit";
import type { ErrorBoundaryProps } from "expo-router";
import { ScrollView, StyleSheet } from "react-native";
import { Button } from "./button";
import { T } from "./text";
import { size, space, useTheme } from "@/theme";

/** Shown if a screen crashes. Saved data is on the device and is not touched. */
export function ErrorScreen({ retry }: ErrorBoundaryProps) {
  const { color } = useTheme();
  return (
    <ScrollView style={{ backgroundColor: color.page }} contentContainerStyle={styles.page}>
      <T as="title">{kitWords.broken.title}</T>
      <T>{kitWords.broken.body}</T>
      <Button label={kitWords.broken.button} onPress={() => void retry()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    flexGrow: 1,
    justifyContent: "center",
    width: "100%",
    maxWidth: size.page,
    alignSelf: "center",
    padding: space.xl,
    gap: space.l,
  },
});
