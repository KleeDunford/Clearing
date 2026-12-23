import { useState } from "react";
import { Platform, Pressable, StyleSheet } from "react-native";
import type {
  FocusEvent,
  GestureResponderEvent,
  PressableProps,
  StyleProp,
  ViewStyle,
} from "react-native";
import { tap } from "@/services/haptics";
import { size, useTheme } from "@/theme";

export interface TapProps extends Omit<PressableProps, "style"> {
  style?: StyleProp<ViewStyle>;
  /** Off for buttons that give their own feedback. */
  haptic?: boolean;
}

/** Browsers also focus a button that was clicked. The ring is for people using the keyboard. */
const fromKeyboard = (e: FocusEvent) =>
  Platform.OS === "web" && (e.target as unknown as Element).matches(":focus-visible");

/** The base of everything tappable: 48 pt or more, a visible focus ring, a calm press. */
export function Tap({ style, haptic = true, onPress, disabled, children, ...rest }: TapProps) {
  const { color } = useTheme();
  const [focused, setFocused] = useState(false);
  const press = (e: GestureResponderEvent) => {
    if (haptic) tap();
    onPress?.(e);
  };
  // In a browser, Enter presses all of these but the space bar presses only buttons. For a choice
  // or a tick the space bar is the usual key.
  const choice = rest.accessibilityRole === "radio" || rest.accessibilityRole === "checkbox";
  const spaceBar: PressableProps["onKeyDown"] = (e) => {
    if (e.nativeEvent.key !== " ") return;
    e.preventDefault();
    press(e as unknown as GestureResponderEvent);
  };
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      {...rest}
      {...(Platform.OS === "web" && choice && !disabled && { onKeyDown: spaceBar })}
      onPress={onPress && press}
      onFocus={(e) => setFocused(fromKeyboard(e))}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        styles.base,
        disabled && styles.disabled,
        style,
        pressed && styles.pressed,
        focused && ({ outline: `3px solid ${color.gold}`, outlineOffset: 2 } as object),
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
