import type { HelpResource } from "@clearing/content/help";
import { StyleSheet, View } from "react-native";
import { T } from "@/components";
import { space } from "@/theme";
import { Actions } from "./actions";

/** Who it is, what they do, when and what it costs, and how to reach them. */
export function Resource({ resource }: { resource: HelpResource }) {
  const { name, what, note, actions } = resource;
  return (
    <View style={styles.resource}>
      <View style={styles.words}>
        <T as="strong" accessibilityRole="header">
          {name}
        </T>
        <T>{what}</T>
        {note ? (
          <T as="small" tone="inkSoft">
            {note}
          </T>
        ) : null}
      </View>
      <Actions actions={actions} />
    </View>
  );
}

const styles = StyleSheet.create({
  resource: { gap: space.m },
  words: { gap: space.xs },
});
