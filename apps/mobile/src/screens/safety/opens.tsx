import { useState } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { LinkRow, useReveal } from "@/components";
import { gap, space, useTheme } from "@/theme";

/** A row of <Lines> that opens in place, for what most people won't need. */
export function Opens({
  title,
  startOpen = false,
  children,
}: {
  title: string;
  startOpen?: boolean;
  children: ReactNode;
}) {
  const { color } = useTheme();
  const [open, setOpen] = useState(startOpen);
  const inside = useReveal(open);
  return (
    <View role="listitem" style={[styles.row, { borderBottomColor: color.line }]}>
      <LinkRow
        first
        title={title}
        right={open ? "chevron-up" : "chevron-down"}
        expanded={open}
        onPress={() => setOpen(!open)}
      />
      {open ? (
        <View ref={inside} style={styles.inside}>
          {children}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { borderBottomWidth: 1 },
  inside: { gap: gap.under, paddingBottom: space.l },
});
