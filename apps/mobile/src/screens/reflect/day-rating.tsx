import { reflect } from "@clearing/content/reflect";
import type { Reflection } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { chosenLook, T, Tap, Tick, useGroupKeys } from "@/components";
import { Weather } from "@/components/art";
import { radius, space, useTheme } from "@/theme";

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
  const group = useGroupKeys();
  return (
    <View ref={group} accessibilityRole="radiogroup" accessibilityLabel={label}>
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
              chosenLook(color, on),
              !on && { backgroundColor: "transparent", borderColor: "transparent" },
            ]}
          >
            <Weather day={n} size={48} />
            <T as={on ? "strong" : "body"} style={styles.word}>
              {words[n]}
            </T>
            {on && <Tick />}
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
    minHeight: 58,
    borderRadius: radius.field,
    // It reaches past the words, so the drawings stand in line with the title.
    marginHorizontal: -space.m,
    paddingHorizontal: space.m,
  },
  word: { flex: 1 },
});
