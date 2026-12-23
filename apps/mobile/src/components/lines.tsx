import type { ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { radius, space, useTheme } from "@/theme";
import { Icon } from "./icon";
import type { IconName } from "./icon";
import { Tap } from "./pressable";
import { spoken } from "./spoken";
import { T } from "./text";

/** A list written on ruled lines, for places to go. Quieter than a stack of cards. */
export function Lines({ children, label }: { children: ReactNode; label?: string }) {
  const { color } = useTheme();
  return (
    <View
      role="list"
      accessibilityLabel={label}
      style={{ borderTopWidth: 1, borderTopColor: color.line }}
    >
      {children}
    </View>
  );
}

/** One line of <Lines>. */
export function Line(props: Omit<LinkRowProps, "first" | "boxed">) {
  const { color } = useTheme();
  return (
    <View role="listitem" style={{ borderBottomWidth: 1, borderBottomColor: color.line }}>
      <LinkRow first {...props} />
    </View>
  );
}

export interface LinkRowProps {
  title: string;
  detail?: string;
  /** A small drawing at the left. Large text on a small phone leaves no room for it. */
  art?: ReactNode;
  /** An aside, in ordinary weight. */
  quiet?: boolean;
  right?: IconName;
  /** No rule over it. */
  first?: boolean;
  /** Lifted off the page, when it stands alone. */
  boxed?: boolean;
  /** For a row that opens in place. */
  expanded?: boolean;
  onPress: () => void;
}

/** A place to go: what it is, a few quiet words if they help, and an arrow. */
export function LinkRow({
  title,
  detail,
  art,
  quiet,
  right = "chevron-right",
  first,
  boxed,
  expanded,
  onPress,
}: LinkRowProps) {
  const { color, textScale } = useTheme();
  const roomy = useWindowDimensions().width / textScale >= 260;
  return (
    <Tap
      onPress={onPress}
      accessibilityLabel={spoken(title, detail)}
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      aria-expanded={expanded}
      style={[
        styles.row,
        !first && !boxed && { borderTopWidth: 1, borderTopColor: color.line },
        boxed && [styles.boxed, { backgroundColor: color.card, borderColor: color.line }],
      ]}
    >
      {roomy ? art : null}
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
  boxed: { borderWidth: 1, borderRadius: radius.card, paddingHorizontal: space.l },
  words: { flex: 1, gap: 2 },
});
