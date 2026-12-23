import { settings } from "@clearing/content/settings";
import type { ReactNode } from "react";
import { Platform, StyleSheet, View } from "react-native";
import type { PressableProps } from "react-native";
import Animated from "react-native-reanimated";
import { T, Tap } from "@/components";
import { motion, space, useTheme } from "@/theme";

/** Switches on ruled lines. Places to go are in components/lines. */
export function Rows({ children }: { children: ReactNode }) {
  const { color } = useTheme();
  return <View style={[styles.rows, { borderTopColor: color.line }]}>{children}</View>;
}

/** One thing that is on or off. The whole row is the switch, and the switch says which it is. */
export function SwitchRow({
  title,
  detail,
  on,
  onChange,
  alone,
}: {
  title: string;
  detail?: string;
  on: boolean;
  onChange: (on: boolean) => void;
  /** Not in a list: no line under it. */
  alone?: boolean;
}) {
  const { color } = useTheme();
  // In a browser the space bar presses only buttons, and for a switch it is the usual key.
  const spaceBar: PressableProps["onKeyDown"] = (e) => {
    if (e.nativeEvent.key !== " ") return;
    e.preventDefault();
    onChange(!on);
  };
  return (
    <View style={!alone && { borderBottomWidth: 1, borderBottomColor: color.line }}>
      <Tap
        onPress={() => onChange(!on)}
        {...(Platform.OS === "web" && { onKeyDown: spaceBar })}
        accessibilityRole="switch"
        accessibilityState={{ checked: on }}
        aria-checked={on}
        // Browsers have no hints, so the detail is part of the name, as it is in lines and choices.
        accessibilityLabel={detail ? `${title}. ${detail}` : title}
        style={styles.switch}
      >
        <View style={styles.top}>
          <T as="strong" style={styles.title}>
            {title}
          </T>
          <Track on={on} />
        </View>
        {detail ? (
          <T as="small" tone="inkSoft">
            {detail}
          </T>
        ) : null}
      </Tap>
    </View>
  );
}

/** Its state shows three ways: the word, the side the knob is on, and filled or empty. */
function Track({ on }: { on: boolean }) {
  const { color, calm, textScale } = useTheme();
  const height = Math.round(34 * textScale);
  const width = Math.round(74 * textScale);
  const knob = height - 2 * EDGE - 3;
  return (
    <View
      aria-hidden
      style={[
        styles.track,
        {
          width,
          height,
          borderRadius: height / 2,
          backgroundColor: on ? color.brand : "transparent",
          borderColor: on ? color.brand : color.lineStrong,
        },
      ]}
    >
      <T
        as="label"
        tone={on ? "onBrand" : "inkSoft"}
        maxFontSizeMultiplier={1}
        center
        style={{ [on ? "marginRight" : "marginLeft"]: knob }}
      >
        {on ? settings.switch.on : settings.switch.off}
      </T>
      <Animated.View
        style={[
          styles.knob,
          {
            width: knob,
            height: knob,
            borderRadius: knob / 2,
            backgroundColor: on ? color.onBrand : color.lineStrong,
            transform: [{ translateX: on ? width - knob - 2 * EDGE - 3 : 0 }],
            transitionProperty: "transform",
            transitionDuration: calm ? 0 : motion.quick,
          },
        ]}
      />
    </View>
  );
}

const EDGE = 3;

const styles = StyleSheet.create({
  rows: { borderTopWidth: 1 },
  switch: { gap: space.xs, minHeight: 64, justifyContent: "center", paddingVertical: space.m },
  top: { flexDirection: "row", alignItems: "center", gap: space.m },
  title: { flex: 1 },
  track: { borderWidth: 1.5, justifyContent: "center" },
  knob: { position: "absolute", left: EDGE, top: EDGE },
});
