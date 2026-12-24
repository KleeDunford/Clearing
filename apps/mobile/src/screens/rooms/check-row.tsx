import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { ChoiceMark, T, Tap, useGroupKeys } from "@/components";
import { tap } from "@/services/haptics";
import { space, type, useTheme } from "@/theme";

/**
 * A step on a list. In rooms and on the safety list a tick means one thing: done. Tapping again
 * takes it away, and the line stays where it is.
 */
export function CheckRow({
  on,
  label,
  onChange,
  last,
}: {
  on: boolean;
  label: string;
  onChange: (on: boolean) => void;
  last?: boolean;
}) {
  const { color, textScale } = useTheme();
  return (
    <Tap
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      aria-checked={on}
      accessibilityLabel={label}
      haptic={false}
      onPress={() => {
        tap(on ? "choice" : "done");
        onChange(!on);
      }}
      style={[styles.row, !last && { borderBottomWidth: 1, borderBottomColor: color.line }]}
    >
      <View style={{ height: type.body.line * textScale, justifyContent: "center" }}>
        <ChoiceMark kind="any" on={on} />
      </View>
      <T tone={on ? "inkSoft" : "ink"} style={styles.words}>
        {label}
      </T>
    </Tap>
  );
}

/** A group of lines with a name read out before them. */
export function CheckList({ label, children }: { label: string; children: ReactNode }) {
  const group = useGroupKeys();
  return (
    <View ref={group} role="group" accessibilityLabel={label}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: space.m, paddingVertical: space.m, minHeight: 56 },
  words: { flex: 1 },
});
