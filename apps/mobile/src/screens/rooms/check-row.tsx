import { useState } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { Icon, T, Tap } from "@/components";
import { arrive } from "@/components/motion/timing";
import { tap } from "@/services/haptics";
import { motion, space, useTheme } from "@/theme";

/**
 * A line on a checklist. Tapping ticks it and tapping again takes the tick away, so a slip of the
 * finger costs nothing. The line stays where it is.
 */
export function CheckRow({
  on,
  label,
  onChange,
  quietWhenOn,
  last,
}: {
  on: boolean;
  label: string;
  onChange: (on: boolean) => void;
  /** For things to do: the words step back once they are done. */
  quietWhenOn?: boolean;
  last?: boolean;
}) {
  const { color, calm } = useTheme();
  // The tick draws itself in when it is made, not when the page opens.
  const [touched, setTouched] = useState(false);
  return (
    <Tap
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      aria-checked={on}
      accessibilityLabel={label}
      haptic={false}
      onPress={() => {
        tap(on || !quietWhenOn ? "choice" : "done");
        setTouched(true);
        onChange(!on);
      }}
      style={[styles.row, !last && { borderBottomWidth: 1, borderBottomColor: color.line }]}
    >
      <Animated.View
        style={[
          styles.ring,
          {
            borderColor: on ? color.brand : color.lineStrong,
            backgroundColor: on ? color.brand : color.card,
            transitionProperty: ["backgroundColor", "borderColor"],
            transitionDuration: calm ? 0 : motion.calm,
          },
        ]}
      >
        {on && (
          <Animated.View style={touched && arrive(calm, { scale: 0.4, y: -3, ms: 420 })}>
            <Icon name="check" size={20} color={color.onBrand} />
          </Animated.View>
        )}
      </Animated.View>
      <T tone={on && quietWhenOn ? "inkSoft" : "ink"} style={styles.words}>
        {label}
      </T>
    </Tap>
  );
}

/** A group of lines with a name read out before them. */
export function CheckList({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View role="group" accessibilityLabel={label}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: space.m, paddingVertical: space.m, minHeight: 56 },
  ring: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  words: { flex: 1, paddingTop: 1 },
});
