import { StyleSheet, View } from "react-native";
import { useTheme } from "@/theme";
import { Art, decorative } from "./art";
import type { Drawing } from "./drawing";
import { visitorLayers, visitors } from "./index";
import type { VisitorArtId } from "./index";
import { TONES } from "./palette";
import { pen } from "./pen";

/**
 * A visitor's head and shoulders as a sketch on a page of the notebook. It is the same drawing as
 * the one in the glade, looked at closely, so it is always the same individual.
 */
export function VisitorPortrait({
  id,
  size,
  dim,
}: {
  id: VisitorArtId;
  size: number;
  /** The night page. Follows the app's light or dark look unless it is given. */
  dim?: boolean;
}) {
  const { portrait }: Drawing = visitors[id];
  const [left, top, side] = portrait;
  const { isDark } = useTheme();
  const light = (dim ?? isDark) ? "lamp" : "day";
  const tone = TONES[light];
  const at = (x: number, y: number) => `${left + x * side},${top + y * side}`;

  // A loose wash behind the head, and the page showing through again below the shoulders.
  const back = pen(tone);
  back.wash(
    [
      at(0.1, 0.24),
      at(0.4, 0.09),
      at(0.76, 0.12),
      at(0.93, 0.4),
      at(0.88, 0.74),
      at(0.5, 0.86),
      at(0.12, 0.7),
    ].join(" "),
    "moss",
    0.34,
    `${at(0.8, 0.2)} ${at(0.2, 0.9)}`,
  );
  const front = pen(tone);
  front.haze(left + side / 2, top + side * 1.04, side * 0.95, side * 0.34, "page", 1);

  const marks = [
    ...back.layers,
    ...visitorLayers(id, { light, weight: 0.7, shadow: false }).slice(0, -1),
    ...front.layers,
  ].flatMap((layer) => layer.marks);

  return (
    <View
      {...decorative}
      style={[
        styles.page,
        {
          width: size,
          height: size,
          borderRadius: size * 0.14,
          backgroundColor: tone("page"),
          borderColor: tone("inkSoft"),
        },
      ]}
    >
      <Art marks={marks} size={size - 2} box={`${left} ${top} ${side} ${side}`} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { overflow: "hidden", borderWidth: 1, pointerEvents: "none" },
});
