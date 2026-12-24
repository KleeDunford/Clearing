import { kitWords } from "@clearing/content/kit";
import { useRef } from "react";
import { StyleSheet, View } from "react-native";
import type { TextInputInstance } from "react-native";
import { radius, size, space, useTheme } from "@/theme";
import { Button } from "./button";
import type { Option } from "./choice";
import { Field } from "./field";
import type { FieldProps } from "./field";
import { useHeardOnce } from "./heard";
import { Icon } from "./icon";
import { moveFocus } from "./place";
import { Tap } from "./pressable";
import { say } from "./say";
import { T } from "./text";

/*
 * Adding to a list, in two ways: a line to write in, and pills that each add something. For
 * ready-made sentences use a <TickList>: a tick adds one and takes it off again, and no line goes
 * away under a finger.
 */

/**
 * A line that adds to a list, with its button. Enter does the same. What was written goes to
 * `onAdd`, trimmed. Then it is said ("Added: It was a gift"), and the line is empty and ready for
 * another. Nothing happens while it is empty.
 *
 *   <AddField label={words.label} value={own} onChangeText={setOwn} onAdd={(text) => add(text)} />
 */
export function AddField({
  onAdd,
  ...field
}: Omit<FieldProps, "ref" | "multiline" | "onSubmitEditing" | "submitBehavior"> & {
  onAdd: (text: string) => void;
}) {
  const box = useRef<TextInputInstance>(null);
  const { value, onChangeText, label } = field;
  const add = () => {
    const text = value.trim();
    if (!text) return;
    onAdd(text);
    onChangeText("");
    say(kitWords.added(text));
    moveFocus(box);
  };
  return (
    <View style={styles.add}>
      <View style={styles.box}>
        <Field
          returnKeyType="done"
          {...field}
          ref={box}
          submitBehavior="submit"
          onSubmitEditing={add}
        />
      </View>
      <Button
        kind="secondary"
        label={kitWords.add}
        hint={field.accessibilityLabel ?? label}
        onPress={add}
        disabled={!value.trim()}
      />
    </View>
  );
}

/**
 * Pills with a plus. Each press adds something, so they are buttons and nothing about them is
 * chosen: "Bought", "A gift". Say what was added, or open it, in `onAdd`.
 */
export function AddPills<V extends string | number>({
  options,
  onAdd,
  label,
}: {
  options: readonly Pick<Option<V>, "value" | "label">[];
  onAdd: (value: V) => void;
  /** Read out before them. */
  label: string;
}) {
  const { color } = useTheme();
  const group = useHeardOnce();
  return (
    <View ref={group} role="group" accessibilityLabel={label} style={styles.pills}>
      {options.map((o) => (
        <Tap
          key={String(o.value)}
          onPress={() => onAdd(o.value)}
          accessibilityLabel={o.label}
          style={[styles.pill, { backgroundColor: color.card, borderColor: color.lineStrong }]}
        >
          <Icon name="plus" size={20} color={color.brand} />
          <T as="label" style={styles.words}>
            {o.label}
          </T>
        </Tap>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  // The button drops under the line when there is little room, as with large text.
  add: { flexDirection: "row", flexWrap: "wrap", alignItems: "flex-end", gap: space.m },
  box: { flexGrow: 1, flexShrink: 1, flexBasis: 220 },
  pills: { flexDirection: "row", flexWrap: "wrap", gap: space.s + 2 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.xs,
    minHeight: size.target,
    maxWidth: "100%",
    borderRadius: radius.pill,
    borderWidth: 1.5,
    paddingLeft: space.m + 2,
    paddingRight: space.l + 6,
    paddingVertical: space.s,
  },
  words: { flexShrink: 1 },
});
