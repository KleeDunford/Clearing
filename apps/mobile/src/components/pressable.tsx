import { useMemo, useRef, useState } from "react";
import type { Ref, RefObject } from "react";
import { Platform, Pressable, StyleSheet } from "react-native";
import type {
  FocusEvent,
  GestureResponderEvent,
  PressableInstance,
  PressableProps,
  StyleProp,
  ViewStyle,
} from "react-native";
import { tap } from "@/services/haptics";
import { size, useTheme } from "@/theme";
import type { Spot } from "./focus";
import { useKeepFocus } from "./place";
import { spoken } from "./spoken";
import { isDoubleTap, useShownAt } from "./steady";
import { bothRefs } from "./step";

export interface TapProps extends Omit<PressableProps, "style" | "ref"> {
  ref?: Ref<PressableInstance>;
  style?: StyleProp<ViewStyle>;
  /** Off for buttons that give their own feedback. */
  haptic?: boolean;
  /**
   * Where focus goes if a press makes this go away or turns it off. Without it, focus goes to the
   * nearest button, or to the title of the page that has come up.
   */
  focusNext?: RefObject<Spot | null>;
}

/** Browsers also focus a button that was clicked. The ring is for people using the keyboard. */
const fromKeyboard = (e: FocusEvent) =>
  Platform.OS === "web" && (e.target as unknown as Element).matches(":focus-visible");

/** In a browser, Enter presses all of these but the space bar presses only buttons. */
const SPACE_BAR = ["radio", "checkbox", "switch"];
/** A second tap here would undo the first. */
const TOGGLES = ["checkbox", "switch"];

/** The base of everything tappable: 48 pt or more, a visible focus ring, a calm press. */
export function Tap({
  style,
  haptic = true,
  focusNext,
  onPress,
  disabled: off,
  ref,
  children,
  ...rest
}: TapProps) {
  const { color } = useTheme();
  const [focused, setFocused] = useState(false);
  const shownAt = useShownAt();
  const last = useRef(-Infinity);
  const role = rest.accessibilityRole ?? "button";
  // Turned off, it would lose the focus it has. While it is busy it keeps that, and does nothing.
  const busy = Platform.OS === "web" && !!rest.accessibilityState?.busy;
  const disabled = !!off && !busy;
  const { spot, notePress } = useKeepFocus(disabled, focusNext);
  const node = useMemo(() => bothRefs(spot, ref), [spot, ref]);
  const { accessibilityLabel: label, accessibilityHint: hint } = rest;
  const press = (e: GestureResponderEvent) => {
    if (busy) return;
    if (isDoubleTap(TOGGLES.includes(role) ? last.current : shownAt)) return;
    last.current = performance.now();
    notePress();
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
      // Browsers have nowhere to put a hint, so it goes after the name.
      accessibilityLabel={Platform.OS === "web" && label ? spoken(label, hint) : label}
      aria-busy={busy || undefined}
      ref={node}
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
