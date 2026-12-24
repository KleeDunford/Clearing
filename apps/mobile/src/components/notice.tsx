import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { radius, space, type, useTheme } from "@/theme";
import { useSay } from "./announce";
import { Icon } from "./icon";
import type { IconName } from "./icon";
import { T } from "./text";

/** A short boxed note. "help" is for safety and support, "problem" for something that failed. */
export function Notice({
  title,
  children,
  kind = "note",
  icon,
}: {
  title?: string;
  children?: ReactNode;
  kind?: "note" | "help" | "problem" | "good";
  icon?: IconName;
}) {
  const { color, textScale } = useTheme();
  // Something that went wrong is said when it comes up, wherever they are.
  const said = [title, typeof children === "string" && children].filter(Boolean).join(". ");
  useSay(kind === "problem" ? said : null, "now");
  const firstLine = (title ? type.strong.line : type.body.line) * textScale;
  const look = {
    note: { bg: color.goldWash, fg: color.gold, icon: "info" as const },
    help: { bg: color.waterWash, fg: color.water, icon: "life-buoy" as const },
    problem: { bg: color.clayWash, fg: color.clay, icon: "alert-circle" as const },
    good: { bg: color.brandWash, fg: color.brand, icon: "check-circle" as const },
  }[kind];
  return (
    <View style={[styles.box, { backgroundColor: look.bg }]}>
      <View style={[styles.icon, { height: firstLine }]}>
        <Icon name={icon ?? look.icon} color={look.fg} />
      </View>
      <View style={styles.text}>
        {title ? <T as="strong">{title}</T> : null}
        {typeof children === "string" ? (
          <T>{children}</T>
        ) : children ? (
          <View style={styles.more}>{children}</View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: "row", gap: space.m, borderRadius: radius.card, padding: space.l },
  icon: { justifyContent: "center" },
  text: { flex: 1, gap: space.xs },
  more: { gap: space.m },
});
