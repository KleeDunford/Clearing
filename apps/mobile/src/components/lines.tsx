import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { space, useTheme } from "@/theme";
import { Icon } from "./icon";
import { Tap } from "./pressable";
import { T } from "./text";

/** A list written on ruled lines, for places to go. Quieter than a stack of cards. */
export function Lines({ children, label }: { children: ReactNode; label?: string }) {
  const { color } = useTheme();
  return (
    <View
      role="list"
      accessibilityLabel={label}
      style={[styles.list, { borderTopColor: color.line }]}
    >
      {children}
    </View>
  );
}

/** One line: what it is, a few quiet words if they help, and an arrow. */
export function Line({
  title,
  detail,
  art,
  onPress,
}: {
  title: string;
  detail?: string;
  /** A small drawing at the left. */
  art?: ReactNode;
  onPress: () => void;
}) {
  const { color } = useTheme();
  return (
    <View role="listitem" style={{ borderBottomWidth: 1, borderBottomColor: color.line }}>
      <Tap
        onPress={onPress}
        accessibilityLabel={detail ? `${title}. ${detail}` : title}
        style={[styles.line, !!art && styles.withArt]}
      >
        {art}
        <View style={styles.words}>
          <T as="strong">{title}</T>
          {detail ? (
            <T as="small" tone="inkSoft">
              {detail}
            </T>
          ) : null}
        </View>
        <Icon name="chevron-right" color={color.inkQuiet} />
      </Tap>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { borderTopWidth: 1 },
  line: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.m,
    minHeight: 60,
    paddingVertical: space.m,
  },
  withArt: { gap: space.l, paddingVertical: space.s },
  words: { flex: 1, gap: 2 },
});
