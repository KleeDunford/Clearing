/** What a gardener keeps in a tin: seed packets, and loose seeds. */
import type { FlowerName } from "@clearing/core";
import { useId } from "react";
import { View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { Sketch, Spot } from "@/components/art";
import { pen } from "@/components/art/ink";
import { artDark, artLight } from "@/components/art/palette";
import { useTheme } from "@/theme";
import { packets } from "./packets";
import { decorative } from "./visitors/art";

const outline = "M12 2R18 7 19 14 16 20 12 22 8 20 5 14 6 7 12 2";
const SEED = "M13 3C19 7 21 14 18 19C16 23 9 23 8 19C6 13 8 7 13 3Z";
const SEEDS = [1, 5, 9].map(
  (seed) => pen(outline, 2.3, seed) + pen("M12 6R14 10 13 14", 1.5, seed),
);

/** A seed packet with the flower that is named on it. Without a kind, any seeds. */
export function Packet({ kind, size }: { kind?: string; size: number }) {
  const known = kind !== undefined && Object.hasOwn(packets, kind);
  return known ? (
    <Sketch drawing={packets[kind as FlowerName]} size={size} />
  ) : (
    <Spot name="seeds" size={size} />
  );
}

/** Drawn seeds, as many as are said beside them. `size` is the length of one. */
export function LooseSeeds({ count, size = 13 }: { count: number; size?: number }) {
  const { isDark } = useTheme();
  const art = isDark ? artDark : artLight;
  const id = useId();
  return (
    <View {...decorative} style={{ flexDirection: "row", flexWrap: "wrap", gap: size * 0.45 }}>
      {Array.from({ length: Math.min(count, 60) }, (_, i) => (
        <Svg
          key={`${id}${i}`}
          width={size}
          height={size}
          viewBox="0 0 24 24"
          // None lies quite like the one before.
          style={{ transform: [{ rotate: `${((i * 53) % 90) - 45}deg` }] }}
        >
          <Path d={SEED} fill={art.honey} fillOpacity={0.55} />
          <Path d={SEEDS[i % SEEDS.length]} fill={art.ink} />
        </Svg>
      ))}
    </View>
  );
}
