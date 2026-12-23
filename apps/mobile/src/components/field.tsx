import { useId, useState } from "react";
import { Platform, StyleSheet, TextInput, View } from "react-native";
import type { TextInputProps, TextStyle } from "react-native";
import { font, gap, radius, size, space, type, useTheme } from "@/theme";
import { roomy, scaleOf, T } from "./text";
import { Ruled } from "./writing";

export interface FieldProps extends Omit<TextInputProps, "style" | "onChange"> {
  label: string;
  help?: string;
  error?: string;
  value: string;
  onChangeText: (value: string) => void;
  /** No box: room to write on the lines of a page. For a sentence or more in a person's own words. */
  ruled?: boolean;
  /** The title of the page asks it already, so the label is read out and not shown again. */
  asked?: boolean;
}

/** A labelled text box. The label is always visible: a placeholder is never the only label. */
export function Field({
  label,
  help,
  error,
  multiline,
  ruled = false,
  asked = false,
  ...rest
}: FieldProps) {
  const { color, textScale } = useTheme();
  const [focused, setFocused] = useState(false);
  const id = useId();
  // An example is set in the serif italic, so nobody takes it for something already written there.
  const example = !rest.value && !!rest.placeholder;
  const tall = multiline || ruled;
  const written = type.written.size * scaleOf("written", textScale);
  const line = type.written.line * scaleOf("written", textScale);
  const page = {
    fontFamily: example ? font.serifItalic : font.serif,
    fontSize: written,
    lineHeight: line,
    minHeight: PAGE * line,
  };
  const box = {
    fontFamily: example ? font.serifItalic : type.body.family,
    // The serif is drawn smaller for its size.
    fontSize: (example ? 20 : type.body.size) * textScale,
    lineHeight: multiline ? type.body.line * textScale : undefined,
    // Three lines at any text size.
    minHeight: multiline ? 3 * type.body.line * textScale + 2 * space.m + 3 : size.button,
    backgroundColor: color.card,
    borderColor: error ? color.clay : focused ? color.brand : color.lineStrong,
    ...(focused && web({ outline: `2px solid ${color.brand}` })),
  };
  const input = (
    <TextInput
      accessibilityLabel={label}
      accessibilityLabelledBy={asked ? undefined : id}
      accessibilityHint={help}
      placeholderTextColor={color.inkQuiet}
      maxFontSizeMultiplier={1.6}
      multiline={tall}
      textAlignVertical={tall ? "top" : "center"}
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
        !ruled && roomy,
        { color: color.ink },
        web({ outline: "none" }),
        // It grows with the words, as it does on a phone.
        tall && web({ fieldSizing: "content" }),
        ruled ? [styles.page, page] : [styles.box, box],
      ]}
    />
  );
  return (
    <View style={styles.wrap}>
      {asked ? null : (
        <T as="label" nativeID={id}>
          {label}
        </T>
      )}
      {help ? (
        <T as="small" tone="inkSoft">
          {help}
        </T>
      ) : null}
      {ruled ? <Ruled strong={focused}>{input}</Ruled> : input}
      {error ? (
        <T as="small" tone="clay" accessibilityLiveRegion="polite">
          {error}
        </T>
      ) : null}
    </View>
  );
}

/** Styles only a browser knows. */
const web = (style: object) => (Platform.OS === "web" ? (style as TextStyle) : null);

/** The lines of a page, before anything is written on it. */
const PAGE = 4;

const styles = StyleSheet.create({
  wrap: { gap: gap.under },
  box: {
    borderWidth: 1.5,
    borderRadius: radius.field,
    paddingHorizontal: space.l,
    paddingVertical: space.m,
  },
  page: { padding: 0, paddingTop: 0, borderWidth: 0, backgroundColor: "transparent" },
});
