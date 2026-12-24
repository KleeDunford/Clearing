import type { SortPile } from "@clearing/core";
import type { SpotName } from "@clearing/content";
import { pileLabels, sortWords } from "@clearing/content/sort";
import { StyleSheet, View } from "react-native";
import { spoken, T } from "@/components";
import { Spot } from "@/components/art";
import { gap, space, useRoom, useTheme } from "@/theme";

/** Each pile has the same drawing wherever it comes up. */
export const PILES: readonly { pile: SortPile; art: SpotName }[] = [
  { pile: "keep", art: "keep" },
  { pile: "letGo", art: "letGo" },
  { pile: "maybe", art: "maybe" },
];

/** What a pile is called, and what it is for. Said as one name to someone who listens. */
export const spokenPile = (pile: SortPile) =>
  spoken(pileLabels[pile].label, pileLabels[pile].detail);

/**
 * One pile across the whole page: the drawing, its name, and what goes in it, in full-size words.
 * Both hands are full, and the phone lies on a table.
 */
export function PileRow({ pile, art }: { pile: SortPile; art: SpotName }) {
  const { width, height } = useRoom();
  const { label, detail } = pileLabels[pile];
  // On a low screen, or with large words, the three of them matter more than the drawings.
  const tallest = height < 460 ? 56 : height < 900 ? 84 : 112;
  const drawing = Math.round(Math.min(tallest, width * 0.215));
  return (
    <>
      <Spot name={art} size={drawing} />
      <View style={styles.words}>
        <T as="heading" accessibilityRole="text">
          {label}
        </T>
        <T>{detail}</T>
      </View>
    </>
  );
}

/** The three piles, for as long as they sort. There is nothing to press, so nothing looks it. */
export function PileRows() {
  const { color } = useTheme();
  return (
    <View role="list" accessibilityLabel={sortWords.sorting.pilesLabel}>
      {PILES.map(({ pile, art }, i) => (
        <View
          key={pile}
          role="listitem"
          accessible
          accessibilityLabel={spokenPile(pile)}
          style={[styles.row, i > 0 && { borderTopWidth: 1, borderTopColor: color.line }]}
        >
          <PileRow pile={pile} art={art} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.l, paddingVertical: gap.under },
  words: { flex: 1, gap: 2 },
});
