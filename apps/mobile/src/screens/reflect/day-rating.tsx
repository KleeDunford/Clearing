import { reflect } from "@clearing/content/reflect";
import type { Reflection } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { Icon, T, Tap } from "@/components";
import { Sketch } from "@/components/art";
import { radius, space, useTheme } from "@/theme";
import { weather } from "./drawings";

type Rating = NonNullable<Reflection["dayRating"]>;
const RATINGS: Rating[] = [1, 2, 3, 4, 5];
const words = reflect.day.ratings;

/** How the day was, in words and weather. One answer, and tapping it again takes it back. */
export function DayRating({
  label,
  value,
  onChange,
}: {
  label: string;
  value: Reflection["dayRating"];
  onChange: (value: Reflection["dayRating"]) => void;
}) {
  const { color } = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.list}>
      {RATINGS.map((n) => {
        const on = n === value;
        return (
          <Tap
            key={n}
            onPress={() => onChange(on ? null : n)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            aria-checked={on}
            accessibilityLabel={words[n]}
            style={[
              styles.row,
              {
                backgroundColor: on ? color.brandWash : "transparent",
                borderColor: on ? color.brand : "transparent",
              },
            ]}
          >
            <Sketch drawing={weather[n]} size={48} />
            <T as={on ? "strong" : "body"} style={styles.word}>
              {words[n]}
            </T>
            {on && <Icon name="check" color={color.brand} />}
          </Tap>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.xs },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.l,
    minHeight: 64,
    borderRadius: radius.field,
    borderWidth: 1.5,
    paddingHorizontal: space.m,
  },
  word: { flex: 1 },
});
