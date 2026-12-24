import { sortNext, sortSkip } from "@clearing/core";
import type { SortPile } from "@clearing/core";
import { pileLabels, placeName, sortWords } from "@clearing/content/sort";
import { StyleSheet, View } from "react-native";
import { ChoiceMark, chosenLook, Tap, TickList, useGroupKeys } from "@/components";
import { store } from "@/data";
import { gap, radius, space, useTheme } from "@/theme";
import { PileRow, PILES, spokenPile } from "./pile-rows";
import type { StepProps } from "./session";

const words = sortWords.piles;

/** The three piles they have in front of them, to tick. Which, never how many. */
export function PilesStep({ draft, edit }: StepProps) {
  const { color } = useTheme();
  const group = useGroupKeys();
  const { piles } = draft;
  const toggle = (pile: SortPile) =>
    edit({ piles: piles.includes(pile) ? piles.filter((p) => p !== pile) : [...piles, pile] });
  const room = store.getData().rooms[draft.roomId ?? ""]?.name;
  return (
    <View style={styles.step}>
      <View ref={group} role="group" accessibilityLabel={words.title} style={styles.piles}>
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
              <PileRow art={art} {...pileLabels[pile]} />
              <ChoiceMark kind="any" on={on} />
            </Tap>
          );
        })}
      </View>
      {/* After too much the spot is kept, and there is nothing to decide. */}
      {placeName(draft, room) && !draft.tooMuch ? (
        <TickList
          label={words.unfinished}
          options={[{ value: "more", label: words.unfinished, detail: words.unfinishedDetail }]}
          value={draft.unfinished ? ["more"] : []}
          onChange={(on) => edit({ unfinished: on.length > 0 })}
        />
      ) : null}
    </View>
  );
}

export const pilesButtons = ({ move }: StepProps) => ({
  next: { onPress: () => move(sortNext) },
  skip: () => move(sortSkip),
});

const styles = StyleSheet.create({
  step: { gap: gap.group },
  piles: { gap: space.m },
  pile: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.m,
    borderRadius: radius.field,
    paddingVertical: space.m,
    paddingHorizontal: space.m,
  },
});
