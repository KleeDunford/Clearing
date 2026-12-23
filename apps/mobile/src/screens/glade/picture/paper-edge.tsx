import { memo } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { useTheme } from "@/theme";

const DEEP = 26;

/** Where a wash stops on rough paper: never straight, and the same every time. */
function shore(width: number, lift: number): string {
  let d = "";
  for (let x = -8; x <= width + 8; x += 7) {
    const y =
      12 +
      5 * Math.sin(x / 57 + 1.1) +
      3 * Math.sin(x / 23 + 0.4) +
      1.6 * Math.sin(x / 9.1) +
      0.8 * Math.sin(x / 4.3 + 2);
    d += `${d ? "L" : "M"}${x} ${(y - lift).toFixed(1)}`;
  }
  return d;
}

/** The picture ends the way paint does, on the same paper as the words below it. */
export const PaperEdge = memo(function PaperEdge({ width }: { width: number }) {
  const { color } = useTheme();
  const close = `L${width + 8} ${DEEP + 4}L-8 ${DEEP + 4}Z`;
  return (
    <View style={styles.edge} aria-hidden>
      <Svg width={width} height={DEEP}>
        <Path d={shore(width, 5) + close} fill={color.page} fillOpacity={0.45} />
        <Path d={shore(width, 0) + close} fill={color.page} />
      </Svg>
    </View>
  );
});

const styles = StyleSheet.create({
  edge: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: -1,
    height: DEEP,
    pointerEvents: "none",
  },
});
