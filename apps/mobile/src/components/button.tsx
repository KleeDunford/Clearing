import { ActivityIndicator, StyleSheet, View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { radius, size, space, useTheme } from "@/theme";
import { Icon } from "./icon";
import type { IconName } from "./icon";
import { Tap } from "./pressable";
import { T } from "./text";

export interface ButtonProps {
  label: string;
  onPress: () => void;
  /** One primary per screen. "danger" is for deleting data, never for keeping or taking a thing. */
  kind?: "primary" | "secondary" | "quiet" | "danger";
  icon?: IconName;
  disabled?: boolean;
  busy?: boolean;
  /** Says more than the label to a screen reader, when the label alone is unclear. */
  hint?: string;
  /** Read out instead of the label, for a number a screen reader would garble ("9 8 8"). */
  spoken?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function Button({
  label,
  onPress,
  kind = "primary",
  icon,
  disabled,
  busy,
  hint,
  spoken = label,
  style,
  testID,
}: ButtonProps) {
  const { color } = useTheme();
  // Turned off, it goes flat and grey but can still be read. Fading it would lose the words.
  const flat = {
    bg: kind === "quiet" ? "transparent" : color.wash,
    border: "transparent",
    tone: "inkQuiet" as const,
  };
  const looks = {
    primary: { bg: color.brand, border: color.brand, tone: "onBrand" as const },
    secondary: { bg: color.card, border: color.lineStrong, tone: "ink" as const },
    quiet: { bg: "transparent", border: "transparent", tone: "brand" as const },
    danger: { bg: color.card, border: color.clay, tone: "clay" as const },
  };
  const look = disabled && !busy ? flat : looks[kind];
  return (
    <Tap
      onPress={onPress}
      disabled={disabled || busy}
      accessibilityLabel={spoken}
      accessibilityHint={hint}
      accessibilityState={{ disabled: !!(disabled || busy), busy: !!busy }}
      testID={testID}
      style={[styles.button, { backgroundColor: look.bg, borderColor: look.border }, style]}
    >
      <View style={styles.row}>
        {busy ? (
          <ActivityIndicator color={color[look.tone]} />
        ) : icon ? (
          <Icon name={icon} size={22} color={color[look.tone]} />
        ) : null}
        {/* Centred words on two lines would drift away from the icon. */}
        <T as="button" tone={look.tone} center={!icon} style={styles.label}>
          {label}
        </T>
      </View>
    </Tap>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: size.button,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    paddingHorizontal: space.xl,
    paddingVertical: space.m,
    alignItems: "center",
    justifyContent: "center",
    // Tap fades what is turned off. A button says it with colour instead, so it can be read.
    opacity: 1,
  },
  row: { flexDirection: "row", alignItems: "center", gap: space.s },
  label: { flexShrink: 1 },
});
