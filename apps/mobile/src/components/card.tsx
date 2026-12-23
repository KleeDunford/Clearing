import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { radius, space, useTheme } from "@/theme";
import type { IconName } from "./icon";
import { LinkRow } from "./lines";

/** The white card: one on a page, for the one main thing. The tints are for a note or an example. */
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

/** The tinted panel for "Right now", with a <LinkRow icon> for each kind of help. Used nowhere else. */
export function Panel({ children }: { children: ReactNode }) {
  const { color } = useTheme();
  return <View style={[styles.panel, { backgroundColor: color.wash }]}>{children}</View>;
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

/** A row on its own that opens something: a <LinkRow> with a rule over and under it. */
export function RowCard({ right, tone: _tone, ...row }: RowCardProps) {
  return <LinkRow {...row} end={right} boxed />;
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.card, borderWidth: 1, padding: space.l + 2, gap: space.m },
  panel: { borderRadius: radius.card, paddingHorizontal: space.l, paddingVertical: space.xs },
});
