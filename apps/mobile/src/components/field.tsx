import { useId, useState } from "react";
import { Platform, StyleSheet, TextInput, View } from "react-native";
import type { TextInputProps } from "react-native";
import { radius, size, space, type, useTheme } from "@/theme";
import { useSay } from "./announce";
import { roomy, T } from "./text";

export interface FieldProps extends Omit<TextInputProps, "style" | "onChange"> {
  label: string;
  help?: string;
  error?: string;
  value: string;
  onChangeText: (value: string) => void;
}

/** A labelled text box. The label is always visible: a placeholder is never the only label. */
export function Field({ label, help, error, multiline, ...rest }: FieldProps) {
  const { color, textScale } = useTheme();
  const [focused, setFocused] = useState(false);
  const id = useId();
  useSay(error);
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
