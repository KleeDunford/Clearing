import { sortNext, sortSkip } from "@clearing/core";
import type { SortPile } from "@clearing/core";
import { pileLabels, sortWords } from "@clearing/content/sort";
import { StyleSheet, View } from "react-native";
import { ChoiceMark, chosenLook, spoken, T, Tap } from "@/components";
import { Spot } from "@/components/art";
import { radius, space, useTheme } from "@/theme";
import { PILES, usePiles } from "./piles-picture";
import type { StepProps } from "./session";

/** The same three piles they had in front of them, to tick. Which, never how many. */
export function PilesStep({ draft: { piles }, edit }: StepProps) {
  const { color } = useTheme();
  const { boxed: beside, drawing } = usePiles();
  const toggle = (pile: SortPile) =>
    edit({ piles: piles.includes(pile) ? piles.filter((p) => p !== pile) : [...piles, pile] });
  return (
    <View
      role="group"
      accessibilityLabel={sortWords.piles.title}
      style={beside ? styles.beside : styles.stacked}
    >
      {PILES.map(({ pile, art }) => {
        const on = piles.includes(pile);
        const { label, detail } = pileLabels[pile];
        return (
          <Tap
            key={pile}
            onPress={() => toggle(pile)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            aria-checked={on}
            accessibilityLabel={spoken(label, detail)}
            style={[styles.tile, beside ? styles.tall : styles.row, chosenLook(color, on)]}
          >
            {beside ? null : <ChoiceMark kind="any" on={on} />}
            <Spot name={art} size={beside ? drawing - 2 * space.s : 56} />
            <View style={beside ? styles.under : styles.words}>
              <T as="strong" center={beside}>
                {label}
              </T>
              {beside ? <ChoiceMark kind="any" on={on} /> : null}
            </View>
          </Tap>
        );
      })}
    </View>
  );
}

export const pilesButtons = ({ move }: StepProps) => ({
  next: { onPress: () => move(sortNext) },
  skip: () => move(sortSkip),
});

const styles = StyleSheet.create({
  beside: { flexDirection: "row", gap: space.s },
  stacked: { gap: space.s },
  tile: { borderRadius: radius.field },
  tall: { flex: 1, alignItems: "center", paddingVertical: space.m },
  row: { flexDirection: "row", alignItems: "center", gap: space.m, padding: space.m },
  under: { alignItems: "center", gap: space.s },
  words: { flex: 1 },
});
