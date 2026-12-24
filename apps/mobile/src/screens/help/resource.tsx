import { helpScreen } from "@clearing/content/help";
import type { HelpResource } from "@clearing/content/help";
import type { Ms } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { T } from "@/components";
import { useNow } from "@/data";
import { space } from "@/theme";
import { Actions } from "./actions";
import { whenItOpens } from "./hours";

/** Who it is, what they do, when and what it costs, and how to reach them. */
export function Resource({
  resource,
  level = 3,
  opens = null,
}: {
  resource: HelpResource;
  /** 2 on a page where no heading stands over it. */
  level?: 2 | 3;
  /** When it opens, if nobody is there now. */
  opens?: Ms | null;
}) {
  const { name, what, note, hours, actions } = resource;
  const now = useNow();
  return (
    <View style={styles.resource}>
      <View style={styles.words}>
        <T as="strong" accessibilityRole="header" level={level}>
          {name}
        </T>
        {opens === null ? null : (
          <T as="label">{helpScreen.closed(whenItOpens(opens, now, hours))}</T>
        )}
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
