import { Children } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { from, gap, InColumns, size, useRoom, useWide } from "@/theme";
import { T } from "./text";

/** Questions one under the other, 28 apart. */
export function Groups({ children }: { children: ReactNode }) {
  return <View style={styles.groups}>{children}</View>;
}

/** One question and its answers: the label close over the control. Keep several in <Groups>. */
export function Group({
  label,
  help,
  children,
}: {
  label: string;
  help?: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.group}>
      <View>
        <T as="label">{label}</T>
        {help ? (
          <T as="small" tone="inkSoft">
            {help}
          </T>
        ) : null}
      </View>
      {children}
    </View>
  );
}

/** The parts of a page one under the other, 36 apart. */
export function Sections({ children }: { children: ReactNode }) {
  return <View style={styles.sections}>{children}</View>;
}

/** One part of a page under its serif heading, set apart by space and not by a box. */
export function Section({
  title,
  note,
  end,
  children,
}: {
  title: string;
  /** A line or two under the heading. */
  note?: string;
  /** Something small at the end of the heading's line. */
  end?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <View style={styles.group}>
      <View style={styles.head}>
        <T as="heading" style={styles.heading}>
          {title}
        </T>
        {end}
      </View>
      {note ? <T tone="inkSoft">{note}</T> : null}
      {children}
    </View>
  );
}

/** A list up to here is one column on every screen: two short ones say less than one. */
const ONE_COLUMN = 4;

/**
 * Side by side from 700 px, one under the other below that, and also where large text leaves each
 * column too narrow. For the parts of a page (a main card, and what goes beside it) and for a long
 * list. Give the <Screen> `wide` too, or they stay in the width of a page.
 *
 * `flow` deals a list of <Line>s out: the first half down the left, the rest down the right. Up to
 * four of them stay in one column, no wider than a page.
 */
export function Columns({
  children,
  between = gap.section,
  flow,
}: {
  children: ReactNode;
  /** The space between them, across and down. */
  between?: number;
  flow?: boolean;
}) {
  const { wide } = useWide();
  const enough = useRoom().width >= from.wide;
  const items = Children.toArray(children);
  const role = flow ? "list" : undefined;
  if (!wide || !enough || (flow && items.length <= ONE_COLUMN))
    return (
      <View role={role} style={[{ gap: flow ? 0 : between }, flow && styles.one]}>
        {items}
      </View>
    );
  const half = Math.ceil(items.length / 2);
  const columns = flow ? [items.slice(0, half), items.slice(half)] : items;
  return (
    <View role={role} style={[styles.columns, { gap: between }]}>
      <InColumns value={true}>
        {columns.map((column, i) => (
          <View key={i} style={styles.column}>
            {column}
          </View>
        ))}
      </InColumns>
    </View>
  );
}

const styles = StyleSheet.create({
  groups: { gap: gap.group },
  group: { gap: gap.under },
  sections: { gap: gap.section },
  head: { flexDirection: "row", alignItems: "center", gap: gap.under },
  heading: { flex: 1 },
  columns: { flexDirection: "row", alignItems: "flex-start" },
  column: { flex: 1, minWidth: 0 },
  one: { width: "100%", maxWidth: size.page },
});
