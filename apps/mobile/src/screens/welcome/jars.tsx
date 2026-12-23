import { onramp } from "@clearing/content/onramp";
import type { Rating10 } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import Svg, { G, Path } from "react-native-svg";
import { T } from "@/components";
import { brush, oval, pen } from "@/components/art/ink";
import { artDark, artLight } from "@/components/art/palette";
import { Enter } from "@/components/motion";
import { space, useTheme } from "@/theme";

/** The guess and how it felt, as two glasses of water. Fuller is more uncomfortable, that's all. */
export function Jars({ guess, end }: { guess: Rating10; end: Rating10 }) {
  const words = onramp.tryResult;
  return (
    <View style={styles.pair}>
      <Enter style={styles.one}>
        <Jar level={guess} label={words.guess} seed={3} />
      </Enter>
      <Enter index={4} style={styles.one}>
        <Jar level={end} label={words.end} seed={8} />
      </Enter>
    </View>
  );
}

const TOP = 20;
const BOTTOM = 106;
/** Glasses are a little narrower at the foot. */
const side = (y: number) => 27 + ((y - TOP) / (BOTTOM - TOP)) * 7;
const glass =
  `M${side(TOP)} ${TOP}L${side(BOTTOM)} ${BOTTOM}R46 109 60 110 74 109 ${120 - side(BOTTOM)} ${BOTTOM}` +
  `L${120 - side(TOP)} ${TOP}${oval(60, TOP, 33, 5)}`;

function Jar({ level, label, seed }: { level: Rating10; label: string; seed: number }) {
  const { isDark } = useTheme();
  const art = isDark ? artDark : artLight;
  const y = BOTTOM - 3 - level * 7.6;
  const [left, right] = [side(y) + 2, 118 - side(y)];
  const water = `M${left} ${y}L${right} ${y}L${116 - side(BOTTOM)} ${BOTTOM}L${side(BOTTOM) + 4} ${BOTTOM}Z`;
  return (
    <>
      <Svg style={styles.glass} viewBox="0 0 120 120" aria-hidden>
        {level > 0 && (
          <G>
            <Path d={brush(water, 1.6, seed)} fill={art.sky} opacity={0.45} />
            <Path d={brush(water, 3, seed + 20)} fill={art.sky} opacity={0.35} />
            <Path d={pen(oval(60, y, (right - left) / 2, 4), 1.1, seed)} fill={art.ink} />
          </G>
        )}
        <Path d={pen(glass, 2, seed)} fill={art.ink} />
      </Svg>
      <T as="label" tone="inkSoft" center>
        {label}
      </T>
      <T as="number" center style={styles.number}>
        {level}
      </T>
    </>
  );
}

const styles = StyleSheet.create({
  pair: { flexDirection: "row", justifyContent: "center", gap: space.l },
  one: { flex: 1, maxWidth: 170, alignItems: "center" },
  glass: { width: "100%", aspectRatio: 1, marginBottom: space.s },
  number: { marginTop: space.xs },
});
