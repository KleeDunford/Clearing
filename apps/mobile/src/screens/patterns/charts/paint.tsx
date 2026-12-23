import { G, Path } from "react-native-svg";
import { brush } from "@/components/art/ink";
import { useTheme } from "@/theme";

const box = (x: number, y: number, w: number, h: number) =>
  `M${x} ${y}L${x + w} ${y}L${x + w} ${y + h}L${x} ${y + h}Z`;

/**
 * A bar painted the way the drawings are: a wash inside an ink line. Its length is exact; its edge
 * is loose by half a point or so. `strong` is for the one the words are about.
 */
export function Stroke({
  x,
  y,
  w,
  h,
  strong = false,
  hollow = false,
  seed = 1,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  strong?: boolean;
  /** Outline alone, for "the others" in a pair. */
  hollow?: boolean;
  seed?: number;
}) {
  const { color } = useTheme();
  if (w <= 0 || h <= 0) return null;
  return (
    <G>
      <Path
        d={brush(box(x, y, w, h), 0.45, seed)}
        fill={color.brand}
        fillOpacity={hollow ? 0 : strong ? 0.92 : 0.34}
        stroke={color.brand}
        strokeWidth={1.25}
        strokeOpacity={hollow ? 0.75 : 0.85}
      />
    </G>
  );
}
