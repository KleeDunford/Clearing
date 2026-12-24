import { memo } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { G, Path } from "react-native-svg";
import { useTheme } from "@/theme";

const DEEP = 26;

/** Where a wash stops on rough paper: never straight, and the same every time. */
function shore(length: number, lift: number): string {
  let d = "";
  for (let x = -8; x <= length + 8; x += 7) {
    const y =
      12 +
      5 * Math.sin(x / 57 + 1.1) +
      3 * Math.sin(x / 23 + 0.4) +
      1.6 * Math.sin(x / 9.1) +
      0.8 * Math.sin(x / 4.3 + 2);
    d += `${d ? "L" : "M"}${x} ${(y - lift).toFixed(1)}`;
  }
  return `${d}L${length + 8} ${DEEP + 4}L-8 ${DEEP + 4}Z`;
}

/** The picture ends the way paint does, on the same paper as the words round it. */
export const PaperEdge = memo(function PaperEdge({
  length,
  side,
}: {
  length: number;
  side: "top" | "bottom" | "left" | "right";
}) {
  const { color, isDark } = useTheme();
  const flat = side === "bottom" || side === "top";
  const turn = {
    bottom: "",
    top: `translate(${length} ${DEEP}) rotate(180)`,
    left: `translate(${DEEP} 0) rotate(90)`,
    right: `translate(0 ${length}) rotate(-90)`,
  };
  return (
    <View style={[styles.edge, styles[side]]} aria-hidden>
      <Svg width={flat ? length : DEEP} height={flat ? DEEP : length}>
        <G transform={turn[side] || undefined}>
          {/* By day a thin wash. At night paint and page are as dark as each other, so the torn
              edge of the paper catches the light. */}
          <Path
            d={shore(length, isDark ? 3.5 : 5)}
            fill={isDark ? color.line : color.page}
            fillOpacity={isDark ? 1 : 0.45}
          />
          <Path d={shore(length, 0)} fill={color.page} />
        </G>
      </Svg>
    </View>
  );
});

const styles = StyleSheet.create({
  edge: { position: "absolute", pointerEvents: "none" },
  bottom: { left: 0, bottom: -1 },
  top: { left: 0, top: -1 },
  left: { left: -1, top: 0 },
  right: { right: -1, top: 0 },
});
