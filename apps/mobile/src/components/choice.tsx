import { kitWords } from "@clearing/content/kit";
import { StyleSheet, View } from "react-native";
import type { ViewStyle } from "react-native";
import Svg, { Path } from "react-native-svg";
import Animated from "react-native-reanimated";
import { motion, radius, size, space, type, useTheme } from "@/theme";
import type { Colors } from "@/theme";
import { pen } from "./art/ink";
import { Icon } from "./icon";
import type { IconName } from "./icon";
import { Tap } from "./pressable";
import { useCurrent } from "./current";
import { useGroupKeys } from "./roving";
import { say } from "./say";
import { spoken } from "./spoken";
import { T } from "./text";

/*
 * Two ways to choose, and no more: a ruled list for sentences, pills for one or two words. Each
 * comes for one answer and for any that fit. A circle means one, a square means any that fit, and
 * what is chosen always looks the same: pale green, a dark green line and a tick.
 *
 * Choosing only chooses. It can bring up something that belongs to the answer, and the page goes on
 * when they press its button, never by itself: the arrow keys pick as they go from one to the next.
 *
 * To add things to a list, use add.tsx.
 */

export interface Option<V extends string | number> {
  value: V;
  label: string;
  detail?: string;
  icon?: IconName;
  /** Where any may be on: this one says there is nothing else, so it and the others take turns. */
  alone?: boolean;
}

interface OneProps<V extends string | number> {
  options: readonly Option<V>[];
  value: V | null;
  onChange: (value: V) => void;
  /** The question, read out before the options. Give it the words of the title if that asks it. */
  label: string;
}

/** Pick one, from sentences. */
export function ChoiceList<V extends string | number>({
  options,
  value,
  onChange,
  label,
}: OneProps<V>) {
  const group = useGroupKeys();
  return (
    <View ref={group} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((o, i) => (
        <Row
          key={String(o.value)}
          kind="one"
          option={o}
          on={o.value === value}
          first={i === 0}
          strong={options.some((other) => other.detail)}
          onPress={() => onChange(o.value)}
        />
      ))}
    </View>
  );
}

interface ManyProps<V extends string | number> {
  options: readonly Option<V>[];
  value: readonly V[];
  onChange: (value: V[]) => void;
  label: string;
}

/** A tick put on, or taken off. What that takes away somewhere else in the list is said. */
function tick<V extends string | number>(
  options: readonly Option<V>[],
  value: readonly V[],
  picked: V,
): V[] {
  if (value.includes(picked)) return value.filter((v) => v !== picked);
  const optionOf = (v: V) => options.find((o) => o.value === v);
  const stay = optionOf(picked)?.alone ? [] : value.filter((v) => !optionOf(v)?.alone);
  const off = value.filter((v) => !stay.includes(v)).map((v) => optionOf(v)?.label ?? "");
  if (off.length) say(kitWords.turnedOff(optionOf(picked)?.label ?? "", off));
  return [...stay, picked];
}

/** One box to tick is no group: its own words say it all. */
const groupOf = (options: readonly unknown[], label: string) =>
  options.length > 1 && ({ role: "group", accessibilityLabel: label } as const);

/** Tick any that fit, from sentences. */
export function TickList<V extends string | number>({
  options,
  value,
  onChange,
  label,
}: ManyProps<V>) {
  const group = useGroupKeys();
  return (
    <View ref={group} {...groupOf(options, label)}>
      {options.map((o, i) => (
        <Row
          key={String(o.value)}
          kind="any"
          option={o}
          on={value.includes(o.value)}
          first={i === 0}
          strong={options.some((other) => other.detail)}
          onPress={() => onChange(tick(options, value, o.value))}
        />
      ))}
    </View>
  );
}

function Row<V extends string | number>({
  kind,
  option: { label, detail, icon },
  on,
  first,
  strong,
  onPress,
}: {
  kind: "one" | "any";
  option: Option<V>;
  on: boolean;
  first: boolean;
  /** The label is a name with a note under it, not a sentence. */
  strong: boolean;
  onPress: () => void;
}) {
  const { color, calm, textScale } = useTheme();
  // The mark belongs to the first line, however many there are.
  const line = { height: type.body.line * textScale, justifyContent: "center" } as const;
  const { ref, onLayout } = useCurrent(on);
  return (
    <Tap
      ref={ref}
      onLayout={onLayout}
      onPress={onPress}
      accessibilityRole={kind === "one" ? "radio" : "checkbox"}
      accessibilityState={{ checked: on }}
      aria-checked={on}
      accessibilityLabel={spoken(label, detail)}
      style={styles.row}
    >
      {first ? null : <View style={[styles.rule, { backgroundColor: color.line }]} />}
      <Animated.View
        style={[
          styles.chosen,
          chosenLook(color, on),
          !on && { backgroundColor: "transparent", borderColor: "transparent" },
          {
            transitionProperty: ["backgroundColor", "borderColor"],
            transitionDuration: calm ? 0 : motion.quick,
          },
        ]}
      />
      <View style={line}>
        <ChoiceMark kind={kind} on={on} />
      </View>
      {icon && (
        <View style={line}>
          <Icon name={icon} color={color.brand} />
        </View>
      )}
      <View style={styles.words}>
        <T as={strong ? "strong" : "body"}>{label}</T>
        {detail ? (
          <T as="small" tone="inkSoft">
            {detail}
          </T>
        ) : null}
      </View>
    </Tap>
  );
}

/**
 * The look of what is chosen, for a choice that is neither a list nor pills (drawn cards, tiles):
 * `style={[styles.card, chosenLook(color, on)]}`. Put a <Tick> or a <ChoiceMark> on it as well.
 */
export function chosenLook(color: Colors, on: boolean): ViewStyle {
  return {
    backgroundColor: on ? color.brandWash : color.card,
    borderColor: on ? color.brand : color.lineStrong,
    borderWidth: 1.5,
  };
}

/** The circle ("one") or square ("any") in front of a choice, with its tick once it is chosen. */
export function ChoiceMark({ kind, on }: { kind: "one" | "any"; on: boolean }) {
  const { color } = useTheme();
  return (
    <View
      style={[
        styles.mark,
        kind === "any" && styles.square,
        { borderColor: on ? color.brand : color.lineStrong, backgroundColor: color.card },
      ]}
    >
      {on && (
        <View style={styles.markTick}>
          <Tick size={26} />
        </View>
      )}
    </View>
  );
}

const TICK = pen("M4 13.5R7 16 9.5 19.5R14 11 21 4", 2.9, 6);

/** A tick, by the same pen as the drawings. */
export function Tick({ size: across = 24 }: { size?: number }) {
  const { color } = useTheme();
  return (
    <Svg width={across} height={across} viewBox="0 0 24 24" aria-hidden accessible={false}>
      <Path d={TICK} fill={color.brand} />
    </Svg>
  );
}

/** Short words that wrap. Any number may be on, or one with `single`. */
export function Chips<V extends string | number>({
  options,
  value,
  onChange,
  label,
  single,
}: ManyProps<V> & {
  /** Picking one replaces the last (and tapping it again clears it). */
  single?: boolean;
}) {
  const { color } = useTheme();
  const group = useGroupKeys();
  return (
    <View
      ref={group}
      {...(single ? { role: "radiogroup", accessibilityLabel: label } : groupOf(options, label))}
      style={styles.chips}
    >
      {options.map((o) => {
        const on = value.includes(o.value);
        return (
          <Tap
            key={String(o.value)}
            onPress={() => onChange(single ? (on ? [] : [o.value]) : tick(options, value, o.value))}
            accessibilityRole={single ? "radio" : "checkbox"}
            accessibilityState={{ checked: on }}
            aria-checked={on}
            accessibilityLabel={o.label}
            style={[styles.chip, chosenLook(color, on), on && styles.chipOn]}
          >
            {on && <Tick size={TICK_SIZE} />}
            <T as="label" style={styles.chipText}>
              {o.label}
            </T>
          </Tap>
        );
      })}
    </View>
  );
}

// The tick takes its room from the sides, so a picked pill is no wider than before and the ones
// after it stay where they were.
const CHIP_SIDE = space.l + 6;
const TICK_SIZE = 20;
const TICK_GAP = 5;

const styles = StyleSheet.create({
  // It reaches past the words on both sides, for what is chosen and for the ring of the keyboard.
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: space.m,
    paddingVertical: space.m + 2,
    marginHorizontal: -space.m,
    paddingHorizontal: space.m,
    borderRadius: radius.field,
  },
  rule: { position: "absolute", top: 0, left: space.m, right: space.m, height: 1 },
  chosen: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    borderRadius: radius.field,
    pointerEvents: "none",
  },
  words: { flex: 1, gap: 2 },
  mark: { width: 26, height: 26, borderRadius: 13, borderWidth: 1.5 },
  square: { borderRadius: 7 },
  // A little out of its circle, as a hand would leave it.
  markTick: { position: "absolute", left: 0, top: -4 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space.s + 2 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: TICK_GAP,
    minHeight: size.target,
    maxWidth: "100%",
    borderRadius: radius.pill,
    paddingHorizontal: CHIP_SIDE,
    paddingVertical: space.s,
  },
  chipOn: { paddingHorizontal: CHIP_SIDE - (TICK_SIZE + TICK_GAP) / 2 },
  chipText: { flexShrink: 1 },
});
