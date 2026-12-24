import { kitWords } from "@clearing/content/kit";
import { useId, useLayoutEffect, useMemo, useState } from "react";
import type { Ref } from "react";
import { Platform, StyleSheet, TextInput, View } from "react-native";
import type { TextInputInstance, TextInputProps, TextStyle } from "react-native";
import { font, gap, radius, size, space, type, useTheme } from "@/theme";
import { useSay } from "./announce";
import { useKeepFocus } from "./place";
import { bothRefs } from "./step";
import { scaleOf, T } from "./text";
import { Ruled } from "./writing";

export interface FieldProps extends Omit<TextInputProps, "style" | "onChange" | "ref"> {
  ref?: Ref<TextInputInstance>;
  label: string;
  help?: string;
  error?: string;
  value: string;
  onChangeText: (value: string) => void;
  /**
   * For a sentence or more: a few lines to start with, and Enter begins a new one. Without it there
   * is one line, for a name or a number, and Enter is `onSubmitEditing`. Both grow with the words.
   */
  multiline?: boolean;
  /** The title of the page asks it already, so the label is read out and not shown again. */
  asked?: boolean;
}

/**
 * A place to write: ruled lines, as in a notebook, and what they write on them in their own hand.
 * The label is always there: an example is never the only one. With `maxLength` it says so when
 * nothing more fits. Focus stays here after Enter. To add to a list, use <AddField>.
 */
export function Field({
  label,
  help,
  error,
  multiline = false,
  asked = false,
  ref,
  value,
  onChangeText,
  ...rest
}: FieldProps) {
  const { color, textScale } = useTheme();
  const [focused, setFocused] = useState(false);
  const id = useId();
  const { maxLength, keyboardType, onSubmitEditing, submitBehavior = "blurAndSubmit" } = rest;
  const full = maxLength && value.length >= maxLength ? kitWords.full(maxLength) : null;
  useSay(error);
  useSay(full);
  // Enter can add what was written and put the box away.
  const { spot } = useKeepFocus<TextInputInstance>(false);
  const node = useMemo(() => bothRefs(spot, ref), [spot, ref]);
  // A name can be longer than a narrow phone is wide. A price or an address stays on its line.
  const wraps = multiline || !keyboardType || keyboardType === "default";
  useLayoutEffect(() => {
    if (!grows && wraps) grow(spot.current);
  }, [spot, wraps, value]);

  const scale = scaleOf("written", textScale);
  const line = type.written.line * scale;
  const words = {
    fontFamily: font.serifItalic,
    fontSize: type.written.size * scale,
    // On an iPhone a line height pushes the words of a single line down.
    lineHeight: wraps || Platform.OS === "web" ? line : undefined,
    minHeight: Math.max(size.target, (multiline ? LINES : 1) * line + ABOVE + BELOW),
    color: color.ink,
    ...(focused && { backgroundColor: color.card }),
  };
  /** Browsers put a new line in anything that wraps, and take the focus away from what doesn't. */
  const web = Platform.OS === "web" && {
    "aria-describedby": [error && `${id}error`, help && `${id}help`].filter(Boolean).join(" "),
    "aria-invalid": !!error,
    // What was typed here is private, and a browser would offer it to the next person.
    autoComplete: rest.autoComplete ?? "off",
    blurOnSubmit: false,
    ...(wraps &&
      !multiline && {
        onKeyPress: ((e) => {
          const { key, isComposing } = e.nativeEvent as unknown as KeyboardEvent;
          rest.onKeyPress?.(e);
          if (key !== "Enter" || isComposing) return;
          e.preventDefault();
          onSubmitEditing?.(e as never);
        }) as TextInputProps["onKeyPress"],
      }),
  };
  return (
    <View style={styles.wrap}>
      {/* The line to write on has the same name, and would say it again. */}
      {asked ? null : (
        <T as="label" aria-hidden>
          {label}
        </T>
      )}
      {help ? (
        <T as="small" tone="inkSoft" nativeID={`${id}help`}>
          {help}
        </T>
      ) : null}
      <View style={!wraps && keyboardType !== "email-address" && styles.short}>
        <Ruled
          to={error ? "error" : focused ? "writing" : "write"}
          above={ABOVE}
          below={wraps ? BELOW : Math.max(BELOW, size.target - line - ABOVE)}
        >
          <TextInput
            ref={node}
            accessibilityLabel={label}
            accessibilityHint={help}
            placeholderTextColor={color.inkQuiet}
            maxFontSizeMultiplier={1.6}
            textAlignVertical={wraps ? "top" : "center"}
            {...rest}
            value={value}
            onChangeText={
              wraps && !multiline
                ? (text) => onChangeText(text.replace(/\s*\n\s*/g, " "))
                : onChangeText
            }
            multiline={wraps}
            submitBehavior={multiline ? rest.submitBehavior : submitBehavior}
            {...web}
            onFocus={(e) => {
              setFocused(true);
              rest.onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              rest.onBlur?.(e);
            }}
            style={[styles.input, words, Platform.OS === "web" && (styles.web as TextStyle)]}
          />
        </Ruled>
      </View>
      {full ? (
        <T as="small" tone="inkSoft">
          {full}
        </T>
      ) : null}
      {error ? (
        <T as="small" tone="clay" nativeID={`${id}error`}>
          {error}
        </T>
      ) : null}
    </View>
  );
}

/** Phones, and most browsers, let it grow with the words. This is for the browsers that don't. */
const grows =
  Platform.OS !== "web" ||
  !!(globalThis as Browser).CSS?.supports?.("field-sizing", "content") ||
  typeof document === "undefined";
interface Browser {
  CSS?: { supports?: (name: string, value: string) => boolean };
}
function grow(spot: TextInputInstance | null) {
  const box = spot as unknown as HTMLElement | null;
  if (!box) return;
  box.style.height = "0";
  box.style.height = `${box.scrollHeight}px`;
}

/** The lines of a longer answer, before anything is written on them. */
const LINES = 4;
/** Inside, over the words and under them, so that one line is 48 high. */
const ABOVE = 10;
const BELOW = 4;

const styles = StyleSheet.create({
  wrap: { gap: gap.under, maxWidth: size.page },
  // A number has no use for the whole width.
  short: { width: 200, maxWidth: "100%" },
  input: {
    paddingTop: ABOVE,
    paddingBottom: BELOW,
    // Words start where the label does, and the paper under them reaches a little further.
    marginHorizontal: -space.s,
    paddingHorizontal: space.s,
    borderWidth: 0,
    borderTopLeftRadius: radius.field / 2,
    borderTopRightRadius: radius.field / 2,
    backgroundColor: "transparent",
  },
  // The line under the words comes into sight with them.
  web: { outlineStyle: "none", fieldSizing: "content", scrollMarginBlock: 24 } as object,
});
