import { StyleSheet, View } from "react-native";
import { radius, size, space, useTheme } from "@/theme";
import { Icon } from "./icon";
import type { IconName } from "./icon";
import { Tap } from "./pressable";
import { useGroupKeys } from "./roving";
import { spoken } from "./spoken";
import { T } from "./text";

export interface Option<V extends string | number> {
  value: V;
  label: string;
  detail?: string;
  icon?: IconName;
}

interface OneProps<V extends string | number> {
  options: readonly Option<V>[];
  value: V | null;
  onChange: (value: V) => void;
  /** Read out before the options. */
  label: string;
}

/** Pick one from a short list of full-width rows. */
export function ChoiceList<V extends string | number>({
  options,
  value,
  onChange,
  label,
}: OneProps<V>) {
  const { color } = useTheme();
  const group = useGroupKeys();
  return (
    <View ref={group} accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.list}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Tap
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            aria-checked={on}
            accessibilityLabel={spoken(o.label, o.detail)}
            style={[
              styles.option,
              {
                backgroundColor: on ? color.brandWash : color.card,
                borderColor: on ? color.brand : color.lineStrong,
              },
            ]}
          >
            {o.icon && <Icon name={o.icon} color={on ? color.brand : color.inkSoft} />}
            <View style={styles.optionText}>
              <T as="strong">{o.label}</T>
              {o.detail ? (
                <T as="small" tone="inkSoft">
                  {o.detail}
                </T>
              ) : null}
            </View>
            <View
              style={[
                styles.dot,
                {
                  borderColor: on ? color.brand : color.lineStrong,
                  backgroundColor: on ? color.brand : "transparent",
                },
              ]}
            >
              {on && <Icon name="check" size={16} color={color.onBrand} />}
            </View>
          </Tap>
        );
      })}
    </View>
  );
}

interface ManyProps<V extends string | number> {
  options: readonly Option<V>[];
  value: readonly V[];
  onChange: (value: V[]) => void;
  label: string;
  /** With `single`, picking one replaces the last (and tapping it again clears it). */
  single?: boolean;
}

/** Short words that wrap. Any number may be on. */
export function Chips<V extends string | number>({
  options,
  value,
  onChange,
  label,
  single,
}: ManyProps<V>) {
  const { color } = useTheme();
  const group = useGroupKeys();
  return (
    <View
      ref={group}
      accessibilityLabel={label}
      role={single ? "radiogroup" : "group"}
      style={styles.chips}
    >
      {options.map((o) => {
        const on = value.includes(o.value);
        return (
          <Tap
            key={String(o.value)}
            onPress={() =>
              onChange(
                on ? value.filter((v) => v !== o.value) : single ? [o.value] : [...value, o.value],
              )
            }
            accessibilityRole={single ? "radio" : "checkbox"}
            accessibilityState={{ checked: on }}
            aria-checked={on}
            accessibilityLabel={o.label}
            style={[
              styles.chip,
              on && styles.chipOn,
              {
                backgroundColor: on ? color.brand : color.card,
                borderColor: on ? color.brand : color.lineStrong,
              },
            ]}
          >
            {on && <Icon name="check" size={CHECK} color={color.onBrand} />}
            <T as="label" tone={on ? "onBrand" : "ink"} style={styles.chipText}>
              {o.label}
            </T>
          </Tap>
        );
      })}
    </View>
  );
}

// The check mark takes its room from the sides, so a picked chip is no wider than before and the
// ones after it stay where they were.
const CHIP_SIDE = space.l + 6;
const CHECK = 18;
const CHECK_GAP = 6;

const styles = StyleSheet.create({
  list: { gap: space.s + 2 },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.m,
    minHeight: 64,
    borderRadius: radius.field,
    borderWidth: 1.5,
    paddingHorizontal: space.l,
    paddingVertical: space.m,
  },
  optionText: { flex: 1, gap: 2 },
  dot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space.s + 2 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: CHECK_GAP,
    minHeight: size.target,
    maxWidth: "100%",
    borderRadius: radius.pill,
    borderWidth: 1.5,
    paddingHorizontal: CHIP_SIDE,
    paddingVertical: space.s,
  },
  chipOn: { paddingHorizontal: CHIP_SIDE - (CHECK + CHECK_GAP) / 2 },
  chipText: { flexShrink: 1 },
});
