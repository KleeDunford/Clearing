import { StyleSheet, View } from "react-native";
import Svg from "react-native-svg";
import { T } from "@/components";
import { space, type, useTheme } from "@/theme";
import { useWordScale } from "./chart";
import { Stroke } from "./paint";

export interface Bar {
  key: string;
  label: string;
  /** How long it is. The longest one fills the room, unless `whole` says what does. */
  value: number;
  /** At its end, in place of the value: "6 of 9". */
  end?: string;
}

interface BarsProps {
  bars: Bar[];
  /** The one the sentence is about. It is painted darker. */
  top: string;
  whole?: number;
  width: number;
}

const THICK = 18;
/** About how wide a letter is, as a part of the text size. */
const LETTER = 0.6;

/** One row for each thing: its name, a bar, its number. Long names stand above their bars. */
export function Bars({ bars, top, whole, width }: BarsProps) {
  const scale = useWordScale();
  const letter = LETTER * type.small.size * scale;
  const names = Math.max(...bars.map((b) => b.label.length)) * letter;
  const ends = Math.max(...bars.map((b) => (b.end ?? `${b.value}`).length + 1)) * letter;
  const beside = names < width * 0.42;
  const room = width - (beside ? names + space.m : 0) - ends - space.s;
  const most = whole ?? Math.max(...bars.map((b) => b.value));
  return (
    <View style={beside ? styles.tight : styles.loose}>
      {bars.map((bar, i) => (
        <View key={bar.key} style={beside ? styles.across : styles.stacked}>
          <T as="small" style={beside && { width: names }}>
            {bar.label}
          </T>
          <View style={styles.bar}>
            {bar.value > 0 && (
              <Svg width={(bar.value / most) * room} height={THICK + 4}>
                <Stroke
                  x={1.5}
                  y={2}
                  w={(bar.value / most) * room - 3}
                  h={THICK}
                  strong={bar.key === top}
                  seed={i + 1}
                />
              </Svg>
            )}
            <T as="label" tone={bar.value ? "ink" : "inkQuiet"}>
              {bar.end ?? bar.value}
            </T>
          </View>
        </View>
      ))}
    </View>
  );
}

const TALL = 84;

/** Side by side, for the days of a week. Turns into rows when the names would touch. */
export function Columns({ bars, top, width, long }: BarsProps & { long: string[] }) {
  const { color } = useTheme();
  const scale = useWordScale();
  const slot = Math.min(width / bars.length, 64);
  const most = Math.max(...bars.map((b) => b.value));
  if (slot < 38 * scale)
    return <Bars bars={bars.map((b, i) => ({ ...b, label: long[i]! }))} top={top} width={width} />;
  const thick = Math.min(24, slot - 14);
  return (
    <View style={styles.columns}>
      {bars.map((bar, i) => {
        const high = (bar.value / most) * TALL;
        return (
          <View key={bar.key} style={[styles.column, { width: slot }]}>
            {bar.value > 0 && (
              <>
                <T as="label">{bar.value}</T>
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
              </>
            )}
            <View style={[styles.floor, { backgroundColor: color.lineStrong }]} />
            <T as="small" tone={bar.key === top ? "ink" : "inkSoft"}>
              {bar.label}
            </T>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tight: { gap: space.s },
  loose: { gap: space.m },
  across: { flexDirection: "row", alignItems: "center", gap: space.m },
  stacked: { gap: 2 },
  bar: { flexDirection: "row", alignItems: "center", gap: space.s },
  columns: { flexDirection: "row", alignItems: "flex-end" },
  column: { alignItems: "center" },
  floor: { height: 1, alignSelf: "stretch", marginBottom: space.xs },
});
