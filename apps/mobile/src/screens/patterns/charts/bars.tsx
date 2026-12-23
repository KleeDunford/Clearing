import { useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Svg from "react-native-svg";
import { T } from "@/components";
import { size, space, type, useTheme } from "@/theme";
import { saidAs, useWordScale } from "./chart";
import { Stroke } from "./paint";

export interface Bar {
  key: string;
  label: string;
  /** Under the label, such as the hours a word covers. */
  note?: string;
  count: number;
  /** What a screen reader says for the whole row. */
  said: string;
}

interface BarsProps {
  bars: Bar[];
  /** The one that stands out, if one does. It is painted darker, and the words name it. */
  top?: string | null;
}

const THICK = 18;
/** Room for "88" after the bar. */
const NUMBER = 30;
/** About how wide a letter is, as a part of the text size. */
const LETTER = 0.6;

const useWidth = () => {
  const [width, setWidth] = useState(Math.min(useWindowDimensions().width - 44, size.page));
  return [
    width,
    (e: { nativeEvent: { layout: { width: number } } }) => setWidth(e.nativeEvent.layout.width),
  ] as const;
};
const longest = (bars: Bar[]) => Math.max(1, ...bars.map((b) => b.count));

/**
 * One row for each thing: its name, a bar, its number. The names sit beside the bars when they
 * are short enough for the screen and the text size, and above them when they are not.
 */
export function Bars({ bars, top = null }: BarsProps) {
  const scale = useWordScale();
  const [width, onLayout] = useWidth();
  const letters = Math.max(...bars.flatMap((b) => [b.label.length, b.note?.length ?? 0]));
  const names = letters * LETTER * type.small.size * scale;
  const beside = names < width * 0.42;
  const room = width - (beside ? names + space.m : 0) - NUMBER * scale;
  const most = longest(bars);
  return (
    <View onLayout={onLayout} style={beside ? styles.tight : styles.loose}>
      {bars.map((bar, i) => {
        const long = (bar.count / most) * room;
        return (
          <View key={bar.key} {...saidAs(bar.said)} style={beside ? styles.across : null}>
            <View style={beside ? { width: names } : styles.above}>
              <T as="small">{bar.label}</T>
              {bar.note ? (
                <T as="small" tone="inkQuiet">
                  {bar.note}
                </T>
              ) : null}
            </View>
            <View style={styles.bar}>
              {bar.count > 0 && (
                <Svg width={long} height={THICK + 4}>
                  <Stroke
                    x={1.5}
                    y={2}
                    w={long - 3}
                    h={THICK}
                    strong={bar.key === top}
                    seed={i + 1}
                  />
                </Svg>
              )}
              <T as="label" tone={bar.count ? "ink" : "inkQuiet"}>
                {bar.count}
              </T>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const TALL = 112;

/** Side by side, for the days of a week. Turns into rows when the names would touch. */
export function Columns({ bars, top = null, short }: BarsProps & { short: string[] }) {
  const { color } = useTheme();
  const scale = useWordScale();
  const [width, onLayout] = useWidth();
  const slot = width / bars.length;
  const most = longest(bars);
  if (slot < 38 * scale)
    return (
      <View onLayout={onLayout}>
        <Bars bars={bars} top={top} />
      </View>
    );
  const thick = Math.min(24, slot - 14);
  return (
    <View onLayout={onLayout} style={styles.columns}>
      {bars.map((bar, i) => {
        const high = (bar.count / most) * TALL;
        return (
          <View key={bar.key} {...saidAs(bar.said)} style={[styles.column, { width: slot }]}>
            <T as="label" tone={bar.count ? "ink" : "inkQuiet"}>
              {bar.count}
            </T>
            {bar.count > 0 && (
              <Svg width={thick + 4} height={high}>
                <Stroke
                  x={2}
                  y={1.5}
                  w={thick}
                  h={high - 1.5}
                  strong={bar.key === top}
                  seed={i + 1}
                />
              </Svg>
            )}
            <View style={[styles.floor, { backgroundColor: color.lineStrong }]} />
            <T as="small" tone="inkSoft">
              {short[i]}
            </T>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tight: { gap: space.m },
  loose: { gap: space.l },
  across: { flexDirection: "row", alignItems: "center", gap: space.m },
  above: { marginBottom: space.xs },
  bar: { flexDirection: "row", alignItems: "center", gap: space.s },
  columns: { flexDirection: "row", alignItems: "flex-end" },
  column: { alignItems: "center" },
  floor: { height: 1, alignSelf: "stretch", marginBottom: space.xs },
});
