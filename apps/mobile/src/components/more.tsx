import { useState } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { space, useTheme } from "@/theme";
import { Icon } from "./icon";
import { Tap } from "./pressable";
import { useReveal } from "./reveal";
import { T } from "./text";

/** Words that stay folded away until they are wanted. The label says what is inside. */
export function More({
  label,
  openLabel = label,
  onOpen,
  children,
}: {
  label: string;
  openLabel?: string;
  /** For what stands somewhere else and is folded with it. */
  onOpen?: (open: boolean) => void;
  children: ReactNode;
}) {
  const { color } = useTheme();
  const [open, setOpen] = useState(false);
  const wrap = useReveal(open);
  return (
    <View ref={wrap} style={styles.wrap}>
      <Tap
        onPress={() => {
          setOpen(!open);
          onOpen?.(!open);
        }}
        accessibilityLabel={open ? openLabel : label}
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        style={styles.row}
      >
        <T as="label" tone="brand" style={styles.label}>
          {open ? openLabel : label}
        </T>
        <Icon name={open ? "chevron-up" : "chevron-down"} color={color.brand} />
      </Tap>
      {open ? children : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.s },
  row: { flexDirection: "row", alignItems: "center", gap: space.s, alignSelf: "flex-start" },
  label: { flexShrink: 1 },
});
