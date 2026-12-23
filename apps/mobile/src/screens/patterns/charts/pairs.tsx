import { StyleSheet, View } from "react-native";
import { T } from "@/components";
import { Glass, GLASS_SHAPE } from "@/components/art/glass";
import { space } from "@/theme";
import { useWordScale } from "./chart";

const HEIGHT = 58;
const IN_A_ROW = 3;

/**
 * Two little glasses for each time they sorted, the same glasses they rated it with. The number
 * stands under each, so nobody has to judge the water. Three pairs to a row, or two with large text.
 */
export function Pairs({ pairs, width }: { pairs: [first: number, then: number][]; width: number }) {
  const scale = useWordScale();
  const pair = 2 * HEIGHT * GLASS_SHAPE + space.xs;
  const across = Math.min(
    IN_A_ROW,
    Math.floor((width + space.l) / (pair * Math.min(scale, 1.3) + space.l)),
  );
  // Never spread so far that a pair stops looking like one.
  const slot = Math.min(width / across, pair + space.xxl);
  return (
    <View style={[styles.rows, { width: slot * across }]}>
      {pairs.map((levels, i) => (
        <View key={i} style={[styles.pair, { width: slot }]}>
          {levels.map((level, j) => (
            <View key={j} style={styles.glass}>
              <Glass level={level} height={HEIGHT} seed={3 + i * 2 + j} />
              <T as="small" tone="inkSoft">
                {level}
              </T>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  rows: { flexDirection: "row", flexWrap: "wrap", rowGap: space.m },
  pair: { flexDirection: "row", gap: space.xs },
  glass: { alignItems: "center" },
});
