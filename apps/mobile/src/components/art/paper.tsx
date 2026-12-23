import { useState } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import Svg, { Path } from "react-native-svg";
import { OnPaper, space, useRoom, useTheme } from "@/theme";
import { brush } from "./ink";
import { artLight } from "./palette";

/**
 * A piece of paper stuck to the page with tape: the label on a box, a memory, a photo. It is a
 * real thing lying on the page, so it stays cream with dark ink when the app is dark, and so does
 * everything on it. It lies a little crooked, and straight as soon as the words are large.
 */
export function Paper({
  children,
  tilt = -1,
  tape = true,
  style,
}: {
  children: ReactNode;
  /** In degrees. Neighbours lean different ways. */
  tilt?: number;
  tape?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { isDark } = useTheme();
  const lean = useRoom().scale > 1.01 ? 0 : tilt;
  return (
    <View style={[styles.wrap, tape && styles.taped, { transform: [{ rotate: `${lean}deg` }] }]}>
      <OnPaper value={true}>
        <Sheet
          style={[
            {
              boxShadow: isDark
                ? "0 3px 10px rgba(0, 0, 0, 0.35)"
                : "0 2px 8px rgba(11, 24, 21, 0.12)",
            },
            style,
          ]}
        >
          {children}
        </Sheet>
      </OnPaper>
      {tape && <Tape turn={-2 * lean - 1} />}
    </View>
  );
}

/** Apart from <Paper>, so that it takes its own colours from the paper look too. */
function Sheet({ children, style }: { children: ReactNode; style: StyleProp<ViewStyle> }) {
  const { color } = useTheme();
  return (
    <View style={[styles.paper, { backgroundColor: color.card, borderColor: color.line }, style]}>
      {children}
    </View>
  );
}

const [LONG, WIDE] = [92, 26];
/** Torn off the roll: straight along its sides, ragged at its ends. */
const strip = (() => {
  const teeth = (x: number, out: number, from: number, to: number) =>
    Array.from({ length: 7 }, (_, i) => {
      const y = from + ((to - from) * i) / 6;
      return `${x + (i % 2 ? out : 0)} ${y.toFixed(1)}`;
    }).join("L");
  return `M${teeth(LONG - 4, 3, 2, WIDE - 2)}L${teeth(4, -3, WIDE - 2, 2)}Z`;
})();
/** Where the glue took and where it didn't. */
const streaks = brush("M12 6L82 5L84 11L10 12ZM20 17L76 16L70 21L26 21Z", 2, 4);

function Tape({ turn }: { turn: number }) {
  return (
    <View style={[styles.tape, { transform: [{ rotate: `${turn}deg` }] }]} aria-hidden>
      <Svg width={LONG} height={WIDE} viewBox={`0 0 ${LONG} ${WIDE}`}>
        <Path d={strip} fill="#F1E2B8" fillOpacity={0.9} />
        <Path d={streaks} fill={artLight.honey} fillOpacity={0.28} />
        <Path d={strip} fill="none" stroke={artLight.honey} strokeOpacity={0.55} strokeWidth={1} />
      </Svg>
    </View>
  );
}

/**
 * Faint ruled lines behind somebody's own words, as in a notebook. `line` is the line height of
 * the words on them (with the text size already in it); `least` keeps empty lines to write on.
 */
export function Ruled({
  children,
  line,
  least = 1,
  style,
}: {
  children: ReactNode;
  line: number;
  least?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { color } = useTheme();
  const [height, setHeight] = useState(least * line);
  const lines = Math.max(least, Math.round(height / line));
  return (
    <View
      onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
      style={[{ minHeight: least * line }, style]}
    >
      <View style={styles.rules} aria-hidden>
        {Array.from({ length: lines }, (_, i) => (
          <View
            key={i}
            style={[styles.rule, { top: Math.round((i + 0.9) * line), backgroundColor: color.ink }]}
          />
        ))}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  // A note, not a banner: on a wide page it keeps the width of a piece of paper.
  wrap: { marginHorizontal: space.xs, maxWidth: 440 },
  taped: { marginTop: space.m },
  paper: { borderRadius: 3, borderWidth: 1, padding: space.s + 2 },
  tape: { position: "absolute", top: -13, alignSelf: "center", pointerEvents: "none" },
  rules: { ...StyleSheet.absoluteFill, overflow: "hidden", pointerEvents: "none" },
  rule: { position: "absolute", left: 0, right: 0, height: 1, opacity: 0.12 },
});
