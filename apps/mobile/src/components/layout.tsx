import { Children } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { from, gap, InColumns, useRoom, useWide } from "@/theme";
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

/**
 * Side by side from 700 px, one under the other below that, and also where large text leaves each
 * column too narrow. For the parts of a page: a main card, and what goes beside it. A long list has
 * <List columns>. Give the <Screen> `wide` too, or they stay in the width of a page.
 */
export function Columns({
  children,
  between = gap.section,
}: {
  children: ReactNode;
  /** The space between them, across and down. */
  between?: number;
}) {
  const { wide } = useWide();
  const enough = useRoom().width >= from.wide;
  if (!wide || !enough) return <View style={{ gap: between }}>{children}</View>;
  return (
    <View style={[styles.columns, { gap: between }]}>
      <InColumns value={true}>
        {Children.toArray(children).map((column, i) => (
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
});
