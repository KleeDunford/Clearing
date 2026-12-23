import { reminders } from "@clearing/content/settings";
import { EVERY_DAY } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { Icon, T, Tap } from "@/components";
import { radius, space, useTheme } from "@/theme";

const { days: words } = reminders;

/** Seven days and "Every day", in rows of four or three, wide enough for an unsteady finger. */
export function Weekdays({
  value,
  onChange,
}: {
  value: readonly number[];
  onChange: (days: number[]) => void;
}) {
  const all = EVERY_DAY.every((d) => value.includes(d));
  return (
    <View style={styles.wrap}>
      <T as="label">{words.label}</T>
      <View role="group" accessibilityLabel={words.label} style={styles.days}>
        {EVERY_DAY.map((day) => {
          const on = value.includes(day);
          return (
            <Day
              key={day}
              label={words.short[day] ?? ""}
              spoken={words.names[day] ?? ""}
              on={on}
              onPress={() =>
                onChange(EVERY_DAY.filter((d) => (d === day ? !on : value.includes(d))))
              }
            />
          );
        })}
        <Day
          label={words.every}
          spoken={words.every}
          on={all}
          onPress={() => onChange(all ? [] : [...EVERY_DAY])}
        />
      </View>
    </View>
  );
}

function Day({
  label,
  spoken,
  on,
  onPress,
}: {
  label: string;
  spoken: string;
  on: boolean;
  onPress: () => void;
}) {
  const { color, textScale } = useTheme();
  return (
    <Tap
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      aria-checked={on}
      accessibilityLabel={spoken}
      style={[
        styles.day,
        {
          minWidth: 60 * textScale,
          backgroundColor: on ? color.brand : color.card,
          borderColor: on ? color.brand : color.lineStrong,
        },
      ]}
    >
      <T as="label" tone={on ? "onBrand" : "ink"} center>
        {label}
      </T>
      <View style={[styles.tick, { borderColor: on ? "transparent" : color.lineStrong }]}>
        {on && <Icon name="check" size={16} color={color.onBrand} />}
      </View>
    </Tap>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.s },
  days: { flexDirection: "row", flexWrap: "wrap", gap: space.s },
  day: {
    flexGrow: 1,
    flexBasis: "21%",
    minHeight: 64,
    paddingVertical: space.s,
    paddingHorizontal: 2,
    borderRadius: radius.field,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    gap: space.xs,
  },
  tick: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
});
