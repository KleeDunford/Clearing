import { twoSidesWords as words } from "@clearing/content/reframes";
import { addReason, NO_REASONS, removeReason } from "@clearing/core";
import type { DateKey, Side, TwoSides } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Button, Field, Icon, Screen, T, Tap } from "@/components";
import { Enter } from "@/components/motion";
import { useToday } from "@/data";
import { onErase } from "@/services/forget";
import { radius, space, useTheme } from "@/theme";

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
  const wide = useWindowDimensions().width >= WIDE;
  const change = (next: TwoSides) => {
    hold(today, next);
    setSides(next);
  };
  const some = sides.keep.length + sides.letGo.length > 0;
  return (
    <Screen title={words.title} lede={words.help} back={onBack}>
      <View style={wide ? styles.wide : styles.narrow}>
        {SIDES.map((side) => (
          <SideList
            key={side}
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
        <Button kind="quiet" label={words.startOver} onPress={() => change(NO_REASONS)} />
      ) : null}
    </Screen>
  );
}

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
  const { color } = useTheme();
  const { label, starters } = words.sides[side];
  const [text, setText] = useState("");
  const add = () => {
    onAdd(text);
    setText("");
  };
  const ideas = starters.filter((idea) => !reasons.includes(idea));
  return (
    <View style={[styles.side, style]}>
      <T as="heading">{label}</T>
      {reasons.length ? (
        <View role="list" style={[styles.reasons, { borderColor: color.line }]}>
          {reasons.map((reason, i) => (
            <View
              key={reason}
              role="listitem"
              style={[styles.reason, i > 0 && { borderTopWidth: 1, borderTopColor: color.line }]}
            >
              <T style={styles.words}>{reason}</T>
              <Tap
                onPress={() => onRemove(reason)}
                accessibilityLabel={words.remove(reason)}
                style={styles.icon}
              >
                <Icon name="x" size={20} color={color.inkQuiet} />
              </Tap>
            </View>
          ))}
        </View>
      ) : null}
      <View style={styles.write}>
        <View style={styles.box}>
          <Field
            label={words.reasonLabel}
            // Both sides say "A reason" to the eye. A screen reader hears which side it is.
            accessibilityLabel={label}
            accessibilityLabelledBy={undefined}
            value={text}
            onChangeText={setText}
            onSubmitEditing={add}
            submitBehavior="submit"
            returnKeyType="done"
            maxLength={160}
          />
        </View>
        <Button kind="secondary" label={words.add} onPress={add} disabled={!text.trim()} />
      </View>
      {ideas.length ? (
        <View>
          {ideas.map((idea) => (
            <Tap key={idea} onPress={() => onAdd(idea)} style={styles.idea}>
              <Icon name="plus" size={20} color={color.brand} />
              <T tone="brand" style={styles.words}>
                {idea}
              </T>
            </Tap>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  narrow: { gap: space.xxl },
  wide: { flexDirection: "row", gap: space.xl },
  half: { flex: 1 },
  side: { gap: space.m },
  reasons: { borderWidth: 1, borderRadius: radius.card, paddingLeft: space.l },
  reason: { flexDirection: "row", alignItems: "center", paddingVertical: space.xs },
  words: { flex: 1 },
  icon: { alignItems: "center", justifyContent: "center" },
  // The button drops under the box when there is little room, as with large text.
  write: { flexDirection: "row", flexWrap: "wrap", alignItems: "flex-end", gap: space.s },
  box: { flexGrow: 1, flexShrink: 1, flexBasis: 220 },
  idea: { flexDirection: "row", alignItems: "center", gap: space.s, paddingVertical: space.xs },
});
