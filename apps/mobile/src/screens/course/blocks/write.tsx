import { lessonWords } from "@clearing/content/learn";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Field, T } from "@/components";
import { space } from "@/theme";
import { asList, asText } from "../answers";
import type { Answer, Block } from "../answers";

interface Props<B> {
  block: B;
  value: Answer | undefined;
  onChange: (value: Answer) => void;
}

export function Write({ block, value, onChange }: Props<Block<"write">>) {
  return (
    <Field
      multiline
      label={block.label}
      help={block.help}
      placeholder={block.placeholder && lessonWords.example(block.placeholder)}
      value={asText(value)}
      onChangeText={onChange}
    />
  );
}

/** Two short lists, side by side when there is room. Saved as [left, right]. */
export function TwoSides({ block, value, onChange }: Props<Block<"twoSides">>) {
  const wide = useWindowDimensions().width >= 620;
  const [left = "", right = ""] = asList(value);
  return (
    <View style={styles.wrap}>
      {block.help ? <T tone="inkSoft">{block.help}</T> : null}
      <View style={[styles.sides, wide && styles.wide]}>
        <View style={wide && styles.side}>
          <Field
            multiline
            label={block.left}
            value={left}
            onChangeText={(text) => onChange([text, right])}
          />
        </View>
        <View style={wide && styles.side}>
          <Field
            multiline
            label={block.right}
            value={right}
            onChangeText={(text) => onChange([left, text])}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.m },
  sides: { gap: space.l },
  wide: { flexDirection: "row" },
  side: { flex: 1 },
});
