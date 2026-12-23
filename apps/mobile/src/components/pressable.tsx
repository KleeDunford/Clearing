import { useState } from "react";
import { Platform, Pressable, StyleSheet } from "react-native";
import type { PressableProps, StyleProp, ViewStyle } from "react-native";
import { tap } from "@/services/haptics";
import { size, useTheme } from "@/theme";

export interface TapProps extends Omit<PressableProps, "style"> {
  style?: StyleProp<ViewStyle>;
  /** Off for buttons that give their own feedback. */
  haptic?: boolean;
}

/** The base of everything tappable: 48 pt or more, a visible focus ring, a calm press. */
export function Tap({ style, haptic = true, onPress, disabled, children, ...rest }: TapProps) {
  const { color } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      {...rest}
      onPress={
        onPress &&
        ((e) => {
          if (haptic) tap();
          onPress(e);
        })
      }
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        styles.base,
        style,
        pressed && styles.pressed,
        disabled && styles.disabled,
        focused &&
          Platform.OS === "web" &&
          ({ outline: `3px solid ${color.gold}`, outlineOffset: 2 } as object),
      ]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: size.target, minWidth: size.target },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.45 },
});
