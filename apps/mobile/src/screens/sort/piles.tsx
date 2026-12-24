import { sortNext, sortSkip } from "@clearing/core";
import type { SortPile } from "@clearing/core";
import { sortWords } from "@clearing/content/sort";
import { StyleSheet, View } from "react-native";
import { ChoiceMark, chosenLook, Tap, useGroupKeys } from "@/components";
import { radius, space, useTheme } from "@/theme";
import { PileRow, PILES, spokenPile } from "./pile-rows";
import type { StepProps } from "./session";

/** The same three piles they had in front of them, to tick. Which, never how many. */
export function PilesStep({ draft: { piles }, edit }: StepProps) {
  const { color } = useTheme();
  const group = useGroupKeys();
  const toggle = (pile: SortPile) =>
    edit({ piles: piles.includes(pile) ? piles.filter((p) => p !== pile) : [...piles, pile] });
  return (
    <View ref={group} role="group" accessibilityLabel={sortWords.piles.title} style={styles.piles}>
      {PILES.map(({ pile, art }) => {
        const on = piles.includes(pile);
        return (
          <Tap
            key={pile}
            onPress={() => toggle(pile)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            aria-checked={on}
            accessibilityLabel={spokenPile(pile)}
            style={[styles.pile, chosenLook(color, on)]}
          >
            <PileRow pile={pile} art={art} />
            <ChoiceMark kind="any" on={on} />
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
  piles: { gap: space.m },
  pile: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.m,
    borderRadius: radius.field,
    paddingVertical: space.s,
    paddingHorizontal: space.m,
  },
});
