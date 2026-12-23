import { StyleSheet, View } from "react-native";
import { More, Screen, T } from "@/components";
import { space, useTheme } from "@/theme";
import { PAGES } from "./pages";
import type { PageId } from "./pages";
import { Resource } from "./resource";

/** One need, on its own page: what to do first, then who to ask. */
export function HelpPageScreen({ id }: { id: PageId }) {
  const { color } = useTheme();
  const { title, intro, tips, resources, more, note } = PAGES[id];
  return (
    <Screen title={title} back backTo="/help">
      <T>{intro}</T>
      {tips ? <Items items={tips} /> : null}
      {resources.map((r) => (
        <View key={r.id} style={[styles.resource, { borderTopColor: color.line }]}>
          <Resource resource={r} />
        </View>
      ))}
      {note ? <T>{note}</T> : null}
      {more ? (
        <View style={[styles.resource, styles.more, { borderTopColor: color.line }]}>
          {more.map((list) => (
            <More key={list.title} label={list.title}>
              <Items items={list.items} />
            </More>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

function Items({ items }: { items: string[] }) {
  const { color } = useTheme();
  return (
    <View role="list" style={styles.items}>
      {items.map((text) => (
        <View key={text} role="listitem" style={styles.item}>
          <View style={[styles.mark, { backgroundColor: color.brand }]} />
          <T style={styles.text}>{text}</T>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  resource: { borderTopWidth: 1, paddingTop: space.l, marginTop: space.xs },
  more: { gap: space.m },
  items: { gap: space.m },
  item: { flexDirection: "row", gap: space.m },
  mark: { width: 7, height: 7, borderRadius: 4, marginTop: 11 },
  text: { flex: 1 },
});
