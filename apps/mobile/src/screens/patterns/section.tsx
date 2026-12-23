import { useState } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Icon, T, Tap } from "@/components";
import { font, space, useTheme } from "@/theme";

/** One thing the notes show: its title, what it says in words, then the picture. */
export function Section({
  title,
  summary,
  children,
}: {
  title: string;
  summary?: string | string[];
  children?: ReactNode;
}) {
  const said = [summary ?? []].flat().join(" ");
  return (
    <View style={styles.section}>
      <View style={styles.words}>
        <T as="heading">{title}</T>
        {said ? <T>{said}</T> : null}
      </View>
      {children}
    </View>
  );
}

interface FindingProps {
  title: string;
  /** What it says, in one line. Empty when the title is enough. */
  finding: string;
  /** The title is a thought, set apart from the app's own words. */
  quoted?: boolean;
  /** The first in a list has no line above it. */
  first?: boolean;
  /** Cuts a long finding short after this many lines. For a note of their own, until it is open. */
  lines?: number;
}

/** One finding of several, in words alone. */
export function Finding({ title, finding, quoted, first }: FindingProps) {
  const { color } = useTheme();
  return (
    <View style={[styles.finding, !first && styles.ruled, { borderTopColor: color.line }]}>
      <Words title={title} finding={finding} quoted={quoted} />
    </View>
  );
}

/** The same, with its picture folded underneath. */
export function Fold({
  startOpen = false,
  children,
  ...finding
}: FindingProps & { startOpen?: boolean; children: ReactNode }) {
  const { color } = useTheme();
  const [open, setOpen] = useState(startOpen);
  return (
    <View style={[!finding.first && styles.ruled, { borderTopColor: color.line }]}>
      <Tap
        onPress={() => setOpen(!open)}
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        accessibilityLabel={
          finding.finding ? `${finding.title}. ${finding.finding}` : finding.title
        }
        style={styles.finding}
      >
        <Words {...finding} lines={open ? undefined : finding.lines} />
        <Icon name={open ? "chevron-up" : "chevron-down"} color={color.brand} />
      </Tap>
      {open ? <View style={styles.inside}>{children}</View> : null}
    </View>
  );
}

function Words({ title, finding, quoted, lines }: FindingProps) {
  return (
    <View style={styles.findingWords}>
      {quoted ? <T style={styles.quote}>{title}</T> : <T as="strong">{title}</T>}
      {finding ? (
        <T tone="inkSoft" numberOfLines={lines}>
          {finding}
        </T>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.l },
  words: { gap: space.s },
  ruled: { borderTopWidth: 1 },
  finding: { flexDirection: "row", alignItems: "center", gap: space.m, paddingVertical: space.m },
  findingWords: { flex: 1, gap: 2 },
  quote: { fontFamily: font.serifItalic },
  inside: { gap: space.m, paddingTop: space.xs, paddingBottom: space.xl },
});
