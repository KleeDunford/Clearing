import { Children, createContext, Fragment, isValidElement } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { from, gap, InColumns, size, useRoom, useWide } from "@/theme";
import { useHeardOnce } from "./heard";

/** Each thing in a <List> is an item of it already, so a <Line> in there is none of its own. */
export const InList = createContext(false);

/** What a list holds, each with its key, also when it comes in pieces. */
const itemsOf = (children: ReactNode, piece = ""): { key: string; item: ReactNode }[] =>
  Children.toArray(children).flatMap((item, i) => {
    if (!isValidElement<{ children?: ReactNode }>(item)) return { key: `${piece}${i}`, item };
    const key = `${piece}${item.key}`;
    return item.type === Fragment ? itemsOf(item.props.children, key) : { key, item };
  });

/** A list up to here is one column on every screen: two short ones say less than one. */
const ONE_COLUMN = 4;

/**
 * Things of one kind, one under another, that have their own look: rooms, cards, the habits on the
 * roadmap. Each child is one of them. A browser says how many there are and which one this is.
 * Ruled rows that open something have <Lines>, which is a list already.
 *
 * `columns` deals them out over two on a wide screen: the first half down the left, the rest down
 * the right. It is still one list, with one count. Up to four stay in one column, no wider than a
 * page. Give the <Screen> `wide` too.
 */
export function List({
  children,
  label,
  columns,
  style,
}: {
  children: ReactNode;
  /** What they are, when no heading over the list says it. */
  label?: string;
  columns?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { wide } = useWide();
  const enough = useRoom().width >= from.wide;
  const list = useHeardOnce();
  const all = itemsOf(children);
  const items = all.map(({ key, item }, i) => (
    <View key={key} role="listitem" {...{ "aria-setsize": all.length, "aria-posinset": i + 1 }}>
      {item}
    </View>
  ));
  const half = Math.ceil(items.length / 2);
  const two = columns && wide && enough && items.length > ONE_COLUMN;
  return (
    <InList value={true}>
      <View
        ref={list}
        role="list"
        accessibilityLabel={label}
        style={[columns && (two ? styles.columns : styles.one), style]}
      >
        {two
          ? [items.slice(0, half), items.slice(half)].map((column, i) => (
              <InColumns key={i} value={true}>
                <View style={styles.column}>{column}</View>
              </InColumns>
            ))
          : items}
      </View>
    </InList>
  );
}

const styles = StyleSheet.create({
  columns: { flexDirection: "row", alignItems: "flex-start", gap: gap.section },
  column: { flex: 1, minWidth: 0 },
  one: { width: "100%", maxWidth: size.page },
});
