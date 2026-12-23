import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { T } from "@/components";
import { space } from "@/theme";

/** A heading and what belongs under it, set apart by space and not by a box. */
export function Section({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <T as="heading">{heading}</T>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ section: { gap: space.m, marginTop: space.l } });
