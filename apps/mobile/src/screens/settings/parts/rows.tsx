import { settings } from "@clearing/content/settings";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { Icon, T, Tap } from "@/components";
import type { IconName } from "@/components";
import { motion, space, useTheme } from "@/theme";

/** Rows on ruled lines, like a page of a notebook. */
export function Rows({ children }: { children: ReactNode }) {
  const { color } = useTheme();
  return <View style={[styles.rows, { borderTopColor: color.line }]}>{children}</View>;
}

const useRule = () => ({ borderBottomWidth: 1, borderBottomColor: useTheme().color.line });

/** Opens a page. */
export function LinkRow({
  icon,
  title,
  detail,
  onPress,
}: {
  icon: IconName;
  title: string;
  detail?: string;
  onPress: () => void;
}) {
  const { color } = useTheme();
  return (
    <View style={useRule()}>
      <Tap
        onPress={onPress}
        accessibilityRole="link"
        accessibilityLabel={detail ? `${title}. ${detail}` : title}
        style={styles.row}
      >
        <Icon name={icon} color={color.brand} />
        <View style={styles.words}>
          <T as="strong">{title}</T>
          {detail ? (
            <T as="small" tone="inkSoft">
              {detail}
            </T>
          ) : null}
        </View>
        <Icon name="chevron-right" color={color.inkQuiet} />
      </Tap>
    </View>
  );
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
  const rule = useRule();
  return (
    <View style={!alone && rule}>
      <Tap
        onPress={() => onChange(!on)}
        accessibilityRole="switch"
        accessibilityState={{ checked: on }}
        aria-checked={on}
        accessibilityLabel={title}
        accessibilityHint={detail}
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
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.m + 2,
    minHeight: 64,
    paddingVertical: space.m,
  },
  words: { flex: 1, gap: 2 },
  switch: { gap: space.xs, minHeight: 64, justifyContent: "center", paddingVertical: space.m },
  top: { flexDirection: "row", alignItems: "center", gap: space.m },
  title: { flex: 1 },
  track: { borderWidth: 1.5, justifyContent: "center" },
  knob: { position: "absolute", left: EDGE, top: EDGE },
});
