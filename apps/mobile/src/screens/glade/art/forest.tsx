import { useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { useNow } from "@/data";
import { useTheme } from "@/theme";
import { phaseFor } from "../picture/places";
import { GladeScene, PaperEdge } from "./scene";
import type { GladePhase, GladeSceneProps } from "./scene";

/**
 * The wood at this hour, as the picture at the top of a page: from edge to edge, and torn off at
 * the bottom where the paper of the page begins. The same picture as in the Clearing tab, only to
 * look at, so it says nothing to a screen reader.
 *
 * Give it the height; it takes the width it is put in. On a page with margins, `bleed` is how much
 * of them it covers, at the sides and at the top.
 */
export function Forest({
  height,
  bleed,
  phase,
  areas = ["glade"],
  spring = "full",
  flowers = [],
  calm,
  torn = "bottom",
}: Partial<Pick<GladeSceneProps, "areas" | "spring" | "flowers" | "calm">> & {
  height: number;
  bleed?: { sides?: number; top?: number };
  /** The light. The hour's own unless it is given: one place never looks two ways. */
  phase?: GladePhase;
  /** Where the page goes on: under it, at its right on a wide window, or all round it. */
  torn?: "bottom" | "right" | "round";
}) {
  const theme = useTheme();
  const now = useNow();
  const window = useWindowDimensions();
  const { sides = 0, top = 0 } = bleed ?? {};
  const [room, setRoom] = useState(window.width);
  // On a wide page it would lose its sky and its ground, so it stops before that.
  const width = Math.round(Math.min(room, Math.max(height * 1.6, 640)));
  // Where it doesn't reach the sides of the window, those are torn too.
  const framed = torn !== "right" && width < window.width;
  return (
    <View
      onLayout={(e) => setRoom(e.nativeEvent.layout.width)}
      style={[styles.room, { height, marginHorizontal: -sides, marginTop: -top }]}
      aria-hidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={{ width, height }}>
        <GladeScene
          width={width}
          height={height}
          phase={phase ?? phaseFor(now)}
          areas={areas}
          spring={spring}
          flowers={flowers}
          calm={calm ?? theme.calm}
        />
        {torn === "round" && <PaperEdge length={width} side="top" />}
        {torn !== "right" && <PaperEdge length={width} side="bottom" />}
        {framed && <PaperEdge length={height} side="left" />}
        {(framed || torn === "right") && <PaperEdge length={height} side="right" />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({ room: { alignItems: "center" } });
