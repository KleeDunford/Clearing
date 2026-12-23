import { useRef, useState } from "react";
import type { Ref } from "react";
import { Platform, Pressable, StyleSheet } from "react-native";
import type {
  FocusEvent,
  GestureResponderEvent,
  PressableProps,
  StyleProp,
  ViewInstance,
  ViewStyle,
} from "react-native";
import { tap } from "@/services/haptics";
import { size, useTheme } from "@/theme";
import { isDoubleTap, useShownAt } from "./steady";

export interface TapProps extends Omit<PressableProps, "style"> {
  ref?: Ref<ViewInstance>;
  style?: StyleProp<ViewStyle>;
  /** Off for buttons that give their own feedback. */
  haptic?: boolean;
}

/** Browsers also focus a button that was clicked. The ring is for people using the keyboard. */
const fromKeyboard = (e: FocusEvent) =>
  Platform.OS === "web" && (e.target as unknown as Element).matches(":focus-visible");

/** In a browser, Enter presses all of these but the space bar presses only buttons. */
const SPACE_BAR = ["radio", "checkbox", "switch"];
/** A second tap here would undo the first. */
const TOGGLES = ["checkbox", "switch"];

/** The base of everything tappable: 48 pt or more, a visible focus ring, a calm press. */
export function Tap({ style, haptic = true, onPress, disabled, children, ...rest }: TapProps) {
  const { color } = useTheme();
  const [focused, setFocused] = useState(false);
  const shownAt = useShownAt();
  const last = useRef(-Infinity);
  const role = rest.accessibilityRole ?? "button";
  const press = (e: GestureResponderEvent) => {
    if (isDoubleTap(TOGGLES.includes(role) ? last.current : shownAt)) return;
    last.current = performance.now();
    if (haptic) tap();
    onPress?.(e);
  };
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
      {...(Platform.OS === "web" &&
        SPACE_BAR.includes(role) &&
        !disabled && { onKeyDown: spaceBar })}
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
