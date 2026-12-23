import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Icon, T, Tap } from "@/components";
import type { IconName } from "@/components";
import { space, useTheme } from "@/theme";

/** One line of a list written straight on the page, with a hairline over all but the first. */
export function LinkRow({
  title,
  detail,
  left,
  quiet,
  right = "chevron-right",
  first,
  expanded,
  onPress,
}: {
  title: string;
  detail?: string;
  /** A small drawing. */
  left?: ReactNode;
  /** An aside, in ordinary weight. */
  quiet?: boolean;
  right?: IconName;
  first?: boolean;
  /** For a row that opens in place. */
  expanded?: boolean;
  onPress: () => void;
}) {
  const { color } = useTheme();
  return (
    <Tap
      onPress={onPress}
      accessibilityLabel={detail ? `${title}. ${detail}` : title}
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      aria-expanded={expanded}
      style={[styles.row, !first && styles.ruled, { borderTopColor: color.line }]}
    >
      {left}
      <View style={styles.words}>
        <T as={quiet ? "body" : "strong"}>{title}</T>
        {detail ? (
          <T as="small" tone="inkSoft">
            {detail}
          </T>
        ) : null}
      </View>
      <Icon name={right} color={color.inkQuiet} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.m,
    minHeight: 64,
    paddingVertical: space.m,
  },
  ruled: { borderTopWidth: 1 },
  words: { flex: 1, gap: 2 },
});
