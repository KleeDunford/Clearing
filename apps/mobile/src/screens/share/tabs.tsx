import { StyleSheet, View } from "react-native";
import { T, Tap, useGroupKeys } from "@/components";
import { size, space, useTheme } from "@/theme";

/** Two or three parts of one screen, side by side. The open one is underlined and darker. */
export function Tabs<V extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly { value: V; label: string }[];
  value: V;
  onChange: (value: V) => void;
  label: string;
}) {
  const { color } = useTheme();
  const group = useGroupKeys();
  return (
    <View
      ref={group}
      accessibilityRole="tablist"
      accessibilityLabel={label}
      style={[styles.tabs, { borderBottomColor: color.line }]}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Tap
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            aria-selected={on}
            style={[styles.tab, { borderBottomColor: on ? color.brand : "transparent" }]}
          >
            <T as="label" tone={on ? "ink" : "inkQuiet"} center>
              {o.label}
            </T>
          </Tap>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: "row", borderBottomWidth: 1 },
  tab: {
    flex: 1,
    minHeight: size.target,
    justifyContent: "flex-end",
    paddingBottom: space.m,
    paddingHorizontal: space.xs,
    borderBottomWidth: 3,
    marginBottom: -1,
  },
});
