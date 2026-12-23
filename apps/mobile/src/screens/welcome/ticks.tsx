import { StyleSheet, View } from "react-native";
import { Icon, T, Tap } from "@/components";
import type { Option } from "@/components";
import { radius, space, useTheme } from "@/theme";

/** A list to tick, written straight on the page. With `single`, picking one lets the last one go. */
export function Ticks<V extends string>({
  options,
  value,
  onChange,
  label,
  single,
}: {
  options: readonly Option<V>[];
  value: readonly V[];
  onChange: (value: V[]) => void;
  /** Read out before the list. */
  label: string;
  single?: boolean;
}) {
  const { color } = useTheme();
  return (
    <View role={single ? "radiogroup" : "group"} accessibilityLabel={label}>
      {options.map((o, i) => {
        const on = value.includes(o.value);
        const toggled = on ? value.filter((v) => v !== o.value) : [...value, o.value];
        return (
          <Tap
            key={o.value}
            onPress={() => onChange(single ? [o.value] : toggled)}
            accessibilityRole={single ? "radio" : "checkbox"}
            accessibilityState={{ checked: on }}
            aria-checked={on}
            accessibilityLabel={o.detail ? `${o.label}. ${o.detail}` : o.label}
            style={[styles.row, i > 0 && styles.ruled, { borderTopColor: color.line }]}
          >
            <View
              style={[
                styles.box,
                single && styles.round,
                {
                  borderColor: on ? color.brand : color.lineStrong,
                  backgroundColor: on ? color.brand : color.card,
                },
              ]}
            >
              {on && <Icon name="check" size={18} color={color.onBrand} />}
            </View>
            <View style={styles.words}>
              <T>{o.label}</T>
              {o.detail ? (
                <T as="small" tone="inkSoft">
                  {o.detail}
                </T>
              ) : null}
            </View>
          </Tap>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.l,
    minHeight: 52,
    paddingVertical: space.m - 2,
  },
  ruled: { borderTopWidth: 1 },
  box: {
    width: 28,
    height: 28,
    borderRadius: radius.field / 2,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  round: { borderRadius: 14 },
  words: { flex: 1 },
});
