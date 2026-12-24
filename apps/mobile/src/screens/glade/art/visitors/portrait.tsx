import { StyleSheet, View } from "react-native";
import { Sketch } from "@/components/art";
import { decorative } from "./art";
import type { VisitorArtId } from "./index";
import { portraitOf } from "./portraits";

/**
 * A visitor as somebody drew them on a page of the notebook: in ink, with a loose wash behind. The
 * same individual as in the glade, met close by and doing what they like best.
 */
export function VisitorPortrait({
  id,
  size,
  part,
  dim,
}: {
  id: VisitorArtId;
  size: number;
  /** The part of their story they are at, which can change how they look. */
  part?: number;
  /** The night page. Follows the app's light or dark look unless it is given. */
  dim?: boolean;
}) {
  return (
    <View {...decorative} style={[styles.page, { width: size, height: size }]}>
      <Sketch drawing={portraitOf(id, part)} size={size} dark={dim} />
    </View>
  );
}

const styles = StyleSheet.create({ page: { pointerEvents: "none" } });
