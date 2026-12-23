import { StyleSheet, View } from "react-native";
import { Card, Chips, Field, T } from "@/components";
import type { Option } from "@/components";
import { Enter } from "@/components/motion";
import { space } from "@/theme";
import { Remove } from "./thing-line";

/**
 * One thing, open to name or change. It is a card, so the ways in it plainly belong to this one
 * thing: tapping "Free" here changes it, and never adds a second.
 */
export function ThingForm<Way extends string>({
  words,
  what,
  onWhat,
  ways,
  way,
  onWay,
  onDone,
  onRemove,
}: {
  words: { how: string; what: { label: string; placeholder: string } };
  what: string;
  onWhat: (what: string) => void;
  ways: readonly Option<Way>[];
  way: Way;
  onWay: (way: Way) => void;
  onDone: () => void;
  onRemove: () => void;
}) {
  return (
    <Enter style={styles.around}>
      <Card>
        <Field
          {...words.what}
          value={what}
          onChangeText={onWhat}
          autoFocus
          maxLength={120}
          returnKeyType="done"
          onSubmitEditing={onDone}
        />
        <View style={styles.how}>
          <T as="label">{words.how}</T>
          <Chips
            single
            label={words.how}
            options={ways}
            value={[way]}
            onChange={([next]) => next && onWay(next)}
          />
        </View>
        <View style={styles.corner}>
          <Remove what={what.trim()} onPress={onRemove} />
        </View>
      </Card>
    </Enter>
  );
}

const styles = StyleSheet.create({
  around: { marginVertical: space.m },
  how: { gap: space.s },
  corner: { position: "absolute", top: space.xs, right: space.s },
});
