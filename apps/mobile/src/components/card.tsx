import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { radius, space, useTheme } from "@/theme";
import { Icon } from "./icon";
import type { IconName } from "./icon";
import { Tap } from "./pressable";
import { T } from "./text";

export function Card({
  children,
  tone = "card",
  style,
}: {
  children: ReactNode;
  tone?: "card" | "wash" | "brandWash" | "goldWash" | "waterWash";
  style?: StyleProp<ViewStyle>;
}) {
  const { color } = useTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: color[tone], borderColor: tone === "card" ? color.line : color[tone] },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export interface RowCardProps {
  title: string;
  detail?: string;
  icon?: IconName;
  onPress: () => void;
  /** Shown at the right instead of the arrow, such as "Done". Not read out: say it in `detail` too. */
  right?: ReactNode;
  tone?: "card" | "wash" | "brandWash";
  testID?: string;
}

/** A whole row that opens something. */
export function RowCard({
  title,
  detail,
  icon,
  onPress,
  right,
  tone = "card",
  testID,
}: RowCardProps) {
  const { color } = useTheme();
  return (
    <Tap
      onPress={onPress}
      accessibilityLabel={detail ? `${title}. ${detail}` : title}
      testID={testID}
      style={[
        styles.card,
        styles.row,
        { backgroundColor: color[tone], borderColor: tone === "card" ? color.line : color[tone] },
      ]}
    >
      {icon && (
        <View
          style={[
            styles.icon,
            { backgroundColor: tone === "brandWash" ? color.card : color.brandWash },
          ]}
        >
          <Icon name={icon} color={color.brand} />
        </View>
      )}
      <View style={styles.text}>
        <T as="strong">{title}</T>
        {detail ? (
          <T as="small" tone="inkSoft">
            {detail}
          </T>
        ) : null}
      </View>
      {right ?? <Icon name="chevron-right" color={color.inkQuiet} />}
    </Tap>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.card, borderWidth: 1, padding: space.l + 2, gap: space.m },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.m,
    minHeight: 72,
    paddingHorizontal: space.l,
  },
  icon: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  text: { flex: 1, gap: 2 },
});
