import { twoSidesWords as words } from "@clearing/content/reframes";
import { addReason, NO_REASONS, removeReason } from "@clearing/core";
import type { DateKey, Side, TwoSides } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { AddField, Button, Screen, T, TickList } from "@/components";
import { Enter } from "@/components/motion";
import { useToday } from "@/data";
import { onErase } from "@/services/forget";
import { space } from "@/theme";

/** Held for the day while the app is open, so going to look at the thing loses nothing. Never stored. */
let held: { day: DateKey; sides: TwoSides } | null = null;
const hold = (day: DateKey, sides: TwoSides) => (held = { day, sides });
onErase(() => (held = null));

const SIDES: readonly Side[] = ["keep", "letGo"];
/** Room for the two sides to stand next to each other. */
const WIDE = 600;

/** Keep it or let it go: two lists, treated the same. Nothing here counts or compares them. */
export function TwoSided({ onBack }: { onBack: () => void }) {
  const today = useToday();
  const [sides, setSides] = useState(() => (held?.day === today ? held.sides : NO_REASONS));
  /** Counts the fresh starts: their own reasons go from the lists as well. */
  const [round, setRound] = useState(0);
  const wide = useWindowDimensions().width >= WIDE;
  const change = (next: TwoSides) => {
    hold(today, next);
    setSides(next);
  };
  const some = sides.keep.length + sides.letGo.length > 0;
  return (
    <Screen title={words.title} lede={words.help} back={onBack} sheet>
      <View style={wide ? styles.wide : styles.narrow}>
        {SIDES.map((side) => (
          <SideList
            key={`${side}${round}`}
            side={side}
            reasons={sides[side]}
            onAdd={(text) => change(addReason(sides, side, text))}
            onRemove={(reason) => change(removeReason(sides, side, reason))}
            style={wide ? styles.half : undefined}
          />
        ))}
      </View>
      {sides.keep.length && sides.letGo.length ? (
        <Enter>
          <T>{words.close}</T>
        </Enter>
      ) : null}
      <T as="small" tone="inkSoft">
        {words.notKept}
      </T>
      {some ? (
        <Button
          kind="quiet"
          label={words.startOver}
          onPress={() => {
            change(NO_REASONS);
            setRound(round + 1);
          }}
        />
      ) : null}
    </Screen>
  );
}

/** Ready-made reasons and their own, in one list. A tick puts one on this side, or takes it off. */
function SideList({
  side,
  reasons,
  onAdd,
  onRemove,
  style,
}: {
  side: Side;
  reasons: readonly string[];
  onAdd: (text: string) => void;
  onRemove: (reason: string) => void;
  style?: object;
}) {
  const { label, starters } = words.sides[side];
  const [text, setText] = useState("");
  // One of their own that is taken off stays in its place, so it can be put back.
  const [own, setOwn] = useState(() => reasons.filter((r) => !starters.includes(r)));
  const add = (reason: string) => {
    if (![...starters, ...own].includes(reason)) setOwn([...own, reason]);
    onAdd(reason);
  };
  return (
    <View style={[styles.side, style]}>
      <T as="heading">{label}</T>
      <TickList
        label={label}
        options={[...starters, ...own].map((reason) => ({ value: reason, label: reason }))}
        value={reasons}
        onChange={(next) => {
          const added = next.find((r) => !reasons.includes(r));
          const removed = reasons.find((r) => !next.includes(r));
          if (added) onAdd(added);
          if (removed) onRemove(removed);
        }}
      />
      <AddField
        label={words.reasonLabel}
        // Both sides say "A reason" to the eye. A screen reader hears which side it is.
        accessibilityLabel={label}
        value={text}
        onChangeText={setText}
        onAdd={add}
        maxLength={160}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  narrow: { gap: space.xxl },
  wide: { flexDirection: "row", gap: space.xl },
  half: { flex: 1 },
  side: { gap: space.m },
});
