import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { T } from "@/components";
import { space } from "@/theme";

/** A question in words above its answers. */
export function Question({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.wrap}>
      <T as="label">{label}</T>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { gap: space.m } });
