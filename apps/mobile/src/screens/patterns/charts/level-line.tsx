import { StyleSheet, View } from "react-native";
import Svg, { Circle, Line, Polyline } from "react-native-svg";
import { T } from "@/components";
import { space, useTheme } from "@/theme";

const EDGE = 9;
/** With more points than this, a dot on each would hide the line. */
const DOTTED = 14;

/**
 * One rating over time, on a few whole levels. The points are evenly spaced, oldest first. The
 * words for the two ends sit above and below, so they never push into the line.
 */
export function LevelLine({
  values,
  low,
  high,
  topWords,
  bottomWords,
  from,
  to,
  width,
  height = 104,
}: {
  values: number[];
  /** The levels at the bottom and the top of the scale. */
  low: number;
  high: number;
  topWords: string;
  bottomWords: string;
  /** Dates, for the first and the latest point. */
  from: string;
  to: string;
  width: number;
  height?: number;
}) {
  const { color } = useTheme();
  const y = (v: number) => EDGE + ((high - v) / (high - low)) * (height - 2 * EDGE);
  const x = (i: number) =>
    values.length < 2 ? width / 2 : EDGE + (i / (values.length - 1)) * (width - 2 * EDGE);
  const levels = Array.from({ length: high - low + 1 }, (_, i) => low + i);
  return (
    <View>
      <T as="small" tone="inkQuiet">
        {topWords}
      </T>
      <Svg width={width} height={height}>
        {levels.map((v) => (
          <Line key={v} x1={0} x2={width} y1={y(v)} y2={y(v)} stroke={color.line} strokeWidth={1} />
        ))}
        <Polyline
          points={values.map((v, i) => `${x(i)},${y(v)}`).join(" ")}
          fill="none"
          stroke={color.brand}
          strokeWidth={2.25}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {values.map((v, i) => {
          const last = i === values.length - 1;
          if (values.length > DOTTED && !last && i > 0) return null;
          return (
            <Circle
              key={i}
              cx={x(i)}
              cy={y(v)}
              r={last ? 6 : 4.5}
              fill={last ? color.brand : color.page}
              stroke={last ? color.page : color.brand}
              strokeWidth={2}
            />
          );
        })}
      </Svg>
      <T as="small" tone="inkQuiet">
        {bottomWords}
      </T>
      <View style={styles.dates}>
        <T as="small" tone="inkSoft">
          {from}
        </T>
        <T as="small" tone="inkSoft">
          {to}
        </T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dates: { flexDirection: "row", justifyContent: "space-between", gap: space.m },
});
