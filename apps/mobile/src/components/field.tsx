import { useId, useMemo, useState } from "react";
import type { Ref } from "react";
import { Platform, StyleSheet, TextInput, View } from "react-native";
import type { TextInputInstance, TextInputProps } from "react-native";
import { radius, size, space, type, useTheme } from "@/theme";
import { useSay } from "./announce";
import { useKeepFocus } from "./place";
import { bothRefs } from "./step";
import { roomy, T } from "./text";

export interface FieldProps extends Omit<TextInputProps, "style" | "onChange" | "ref"> {
  ref?: Ref<TextInputInstance>;
  label: string;
  help?: string;
  error?: string;
  value: string;
  onChangeText: (value: string) => void;
}

/** A labelled text box. The label is always visible: a placeholder is never the only label. */
export function Field({ label, help, error, multiline, ref, ...rest }: FieldProps) {
  const { color, textScale } = useTheme();
  const [focused, setFocused] = useState(false);
  const id = useId();
  useSay(error);
  // Enter can add what was written and put the box away.
  const { spot } = useKeepFocus<TextInputInstance>(false);
  const node = useMemo(() => bothRefs(spot, ref), [spot, ref]);
  return (
    <View style={styles.wrap}>
      <T as="label" nativeID={id}>
        {label}
      </T>
      {help ? (
        <T as="small" tone="inkSoft" nativeID={`${id}help`}>
          {help}
        </T>
      ) : null}
      <TextInput
        ref={node}
        accessibilityLabel={label}
        accessibilityLabelledBy={id}
        accessibilityHint={help}
        {...(Platform.OS === "web" && {
          "aria-describedby": [error && `${id}error`, help && `${id}help`]
            .filter(Boolean)
            .join(" "),
          "aria-invalid": !!error,
        })}
        placeholderTextColor={color.inkQuiet}
        maxFontSizeMultiplier={1.6}
        multiline={multiline}
        textAlignVertical={multiline ? "top" : "center"}
        {...rest}
        onFocus={(e) => {
          setFocused(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          rest.onBlur?.(e);
        }}
        style={[
          roomy,
          styles.input,
          multiline && {
            // Three lines at any text size. It grows with the words, as it does on a phone.
            minHeight: 3 * type.body.line * textScale + 2 * space.m + 3,
            ...(Platform.OS === "web" && ({ fieldSizing: "content" } as object)),
          },
          {
            fontFamily: type.body.family,
            fontSize: type.body.size * textScale,
            lineHeight: multiline ? type.body.line * textScale : undefined,
            color: color.ink,
            backgroundColor: color.card,
            borderColor: error ? color.clay : focused ? color.brand : color.lineStrong,
            ...(Platform.OS === "web" &&
              ({ outline: focused ? `2px solid ${color.brand}` : "none" } as object)),
          },
        ]}
      />
      {error ? (
        <T as="small" tone="clay" nativeID={`${id}error`}>
          {error}
        </T>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  input: {
    minHeight: size.button,
    borderWidth: 1.5,
    borderRadius: radius.field,
    paddingHorizontal: space.l,
    paddingVertical: space.m,
  },
});
