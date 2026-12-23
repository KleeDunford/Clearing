import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { T } from "@/components";
import { space } from "@/theme";

/** One question within a step, with its answers under it. */
export function Ask({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.ask}>
      <T as="strong">{label}</T>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ ask: { gap: space.m } });
