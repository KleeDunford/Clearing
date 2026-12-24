import type { Ref } from "react";
import { StyleSheet, View } from "react-native";
import type { ViewInstance } from "react-native";
import { Card, Chips, Field, Group } from "@/components";
import type { Option } from "@/components";
import { Enter } from "@/components/motion";
import { space } from "@/theme";
import { Remove } from "./thing-line";

/**
 * One thing, open to name or change. It is a card, so the ways in it plainly belong to this one
 * thing: tapping "Free" here changes it, and never adds a second.
 */
export function ThingForm<Way extends string>({
  ref,
  words,
  what,
  onWhat,
  ways,
  way,
  askWay,
  onWay,
  onDone,
  onRemove,
}: {
  /** The whole of it, so that the page can scroll to show it when it opens. */
  ref: Ref<ViewInstance>;
  words: { how: string; what: { label: string; placeholder: string } };
  what: string;
  onWhat: (what: string) => void;
  ways: readonly Option<Way>[];
  way: Way | null;
  askWay: boolean;
  onWay: (way: Way | null) => void;
  onDone: () => void;
  onRemove: () => void;
}) {
  return (
    <Enter style={styles.around}>
      <View ref={ref}>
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
          {askWay ? (
            <Group label={words.how}>
              <Chips
                single
                label={words.how}
                options={ways}
                value={way ? [way] : []}
                onChange={([next = null]) => onWay(next)}
              />
            </Group>
          ) : null}
          <View style={styles.corner}>
            <Remove what={what.trim()} onPress={onRemove} />
          </View>
        </Card>
      </View>
    </Enter>
  );
}

const styles = StyleSheet.create({
  around: { marginVertical: space.m },
  corner: { position: "absolute", top: space.xs, right: space.s },
});
