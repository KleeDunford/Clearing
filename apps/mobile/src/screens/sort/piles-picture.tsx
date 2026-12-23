import type { SortPile } from "@clearing/core";
import type { SpotName } from "@clearing/content";
import { pileLabels, sortWords } from "@clearing/content/sort";
import { StyleSheet, View } from "react-native";
import { spoken, T } from "@/components";
import { Spot } from "@/components/art";
import { gap, size, space, useRoom } from "@/theme";

/** Each pile has the same drawing wherever it comes up. */
export const PILES: readonly { pile: SortPile; art: SpotName }[] = [
  { pile: "keep", art: "keep" },
  { pile: "letGo", art: "letGo" },
  { pile: "maybe", art: "maybe" },
];

/**
 * Whether three piles fit side by side with their names under them (`boxed`: inside a frame each),
 * and how large they can be.
 */
export function usePiles() {
  const { width, height, scale } = useRoom();
  const across = Math.min(width * scale, size.page) - 2 * size.margin;
  return {
    beside: width >= 236,
    boxed: width >= 280,
    // On its side a phone has no height to spare, and the names matter more than the drawings.
    drawing: Math.round(Math.min(height < 460 ? 84 : 148, (across - 2 * space.s) / 3)),
  };
}

/** The three piles as they lie in the room. Read from a step away, and nothing to press. */
export function PilesPicture() {
  const { beside, drawing } = usePiles();
  return (
    <View
      role="list"
      accessibilityLabel={sortWords.sorting.pilesLabel}
      style={beside ? styles.beside : styles.stacked}
    >
      {PILES.map(({ pile, art }) => {
        const { label, detail } = pileLabels[pile];
        return (
          <View
            key={pile}
            role="listitem"
            accessible
            accessibilityLabel={spoken(label, detail)}
            style={beside ? styles.pile : styles.row}
          >
            <Spot name={art} size={beside ? drawing : 64} />
            <T as="heading" center={beside} accessibilityRole="text">
              {label}
            </T>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  beside: { flexDirection: "row", justifyContent: "space-between", gap: space.s },
  stacked: { gap: gap.under },
  pile: { flex: 1, alignItems: "center", gap: space.xs },
  row: { flexDirection: "row", alignItems: "center", gap: space.l },
});
