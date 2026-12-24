import type { SortPile } from "@clearing/core";
import type { SpotName } from "@clearing/content";
import { pileLabels, sortWords } from "@clearing/content/sort";
import { StyleSheet, View } from "react-native";
import { spoken, T } from "@/components";
import { Spot } from "@/components/art";
import { drawing, space, useDrawing } from "@/theme";

/** Each pile has the same drawing wherever it comes up. */
export const PILES: readonly { pile: SortPile; art: SpotName }[] = [
  { pile: "keep", art: "keep" },
  { pile: "letGo", art: "letGo" },
  { pile: "maybe", art: "maybe" },
];

/** What a pile is called, and what it is for. Said as one name to someone who listens. */
export const spokenPile = (pile: SortPile) =>
  spoken(pileLabels[pile].label, pileLabels[pile].detail);

/** One pile: the drawing, its name, and what goes in it. */
export function PileRow({ art, label, detail }: { art: SpotName; label: string; detail?: string }) {
  return (
    <>
      {/* No larger on a wide page: a laptop is low, and all of them belong in sight. */}
      <Spot name={art} size={Math.min(useDrawing().row, drawing.row[0])} />
      <View style={styles.words}>
        <T as="strong">{label}</T>
        <T tone="inkSoft">{detail}</T>
      </View>
    </>
  );
}

const { pilesLabel, notYours } = sortWords.sorting;

/**
 * What goes where, for as long as they sort: the three piles, and what isn't theirs. The piles are on
 * the table and not on the phone, so this has no rules, frames or arrows: nothing looks as if it
 * could be pressed.
 */
export function PileRows() {
  const rows = [
    ...PILES.map(({ pile, art }) => ({ art, ...pileLabels[pile] })),
    { art: "chairs" as const, ...notYours },
  ];
  return (
    <View role="list" accessibilityLabel={pilesLabel} style={styles.rows}>
      {rows.map((row) => (
        <View
          key={row.label}
          role="listitem"
          accessible
          accessibilityLabel={spoken(row.label, row.detail)}
          style={styles.row}
        >
          <PileRow {...row} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  rows: { gap: space.m },
  row: { flexDirection: "row", alignItems: "center", gap: space.m },
  words: { flex: 1 },
});
