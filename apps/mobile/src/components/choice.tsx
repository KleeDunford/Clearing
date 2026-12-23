import { StyleSheet, View } from "react-native";
import { radius, size, space, useTheme } from "@/theme";
import { Icon } from "./icon";
import type { IconName } from "./icon";
import { Tap } from "./pressable";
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
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.list}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Tap
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            aria-checked={on}
            accessibilityLabel={o.detail ? `${o.label}. ${o.detail}` : o.label}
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
  return (
    <View accessibilityLabel={label} role="group" style={styles.chips}>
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
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            aria-checked={on}
            accessibilityLabel={o.label}
            style={[
              styles.chip,
              {
                backgroundColor: on ? color.brand : color.card,
                borderColor: on ? color.brand : color.lineStrong,
              },
            ]}
          >
            {on && <Icon name="check" size={18} color={color.onBrand} />}
            <T as="label" tone={on ? "onBrand" : "ink"} style={styles.chipText}>
              {o.label}
            </T>
          </Tap>
        );
      })}
    </View>
  );
}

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
    gap: 6,
    minHeight: size.target,
    maxWidth: "100%",
    borderRadius: radius.pill,
    borderWidth: 1.5,
    paddingHorizontal: space.l + 2,
    paddingVertical: space.s,
  },
  chipText: { flexShrink: 1 },
});
