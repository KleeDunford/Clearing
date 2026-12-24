import { StyleSheet, View } from "react-native";
import { Glass, GLASS_SHAPE } from "@/components/art/glass";
import { space } from "@/theme";
import { ByHand } from "./by-hand";
import { useWordScale } from "./chart";

const TALL = 72;
/** Next to each other, or two where a word wouldn't fit under its glass. The rest go under them. */
const PAIRS = 3;
/** The longest word under a glass, at the usual size. */
const WORD = 38;
const IN_PAIR = 2;
/** Between the glasses of a pair, and at the least between two pairs. */
const CLOSE = 2;
const APART = space.l;

/**
 * Two glasses for each time the sentence is about, the same glasses they rated it with. What the two
 * are is written once, under the first pair. The numbers are left to a screen reader: the water says
 * it.
 */
export function Pairs({
  pairs,
  names,
  width,
}: {
  /** The latest comes last. */
  pairs: [first: number, then: number][];
  names: [first: string, then: string];
  width: number;
}) {
  const inRow = (n: number) => (width - (n - 1) * APART) / n / IN_PAIR - CLOSE / 2;
  const beside = inRow(PAIRS) < WORD * useWordScale() ? PAIRS - 1 : PAIRS;
  const fits = inRow(beside);
  const height = Math.min(TALL, Math.floor(fits / GLASS_SHAPE));
  const glass = height * GLASS_SHAPE;
  const pair = IN_PAIR * glass + CLOSE;
  return (
    <View style={[styles.rows, { maxWidth: beside * pair + (beside - 1) * APART + 1 }]}>
      {pairs.map((levels, i) => (
        <View key={i} style={styles.pair}>
          {levels.map((level, j) => (
            <View key={j}>
              <Glass level={level} height={height} seed={3 + i * IN_PAIR + j} />
              {i === 0 && (
                <View style={[styles.name, { width: glass }]}>
                  <ByHand>{names[j]!}</ByHand>
                </View>
              )}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  rows: { flexDirection: "row", flexWrap: "wrap", columnGap: APART, rowGap: space.m },
  pair: { flexDirection: "row", gap: CLOSE },
  name: { alignItems: "center" },
});
