import { useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { useNow } from "@/data";
import { GladeScene } from "@/screens/glade/art/scene";
import type { GladeSceneProps } from "@/screens/glade/art/scene";
import { phaseFor } from "@/screens/glade/picture/places";
import { radius, size, useTheme } from "@/theme";
import { useRoom } from "./use-room";

/**
 * The clearing at this time of day, as a picture to rest the eyes on. It says nothing and does
 * nothing. The light is the hour's, as in the Clearing tab: one place never looks two ways.
 */
export function GladePicture({
  areas = ["glade"],
  spring = "full",
  others,
}: Partial<Pick<GladeSceneProps, "areas" | "spring">> & {
  /** The height everything else on the screen needs. The picture gives way to it, down to a strip. */
  others: number;
}) {
  const { calm } = useTheme();
  const { scale } = useRoom();
  const window = useWindowDimensions();
  const [width, setWidth] = useState(Math.min(window.width - 44, size.page));
  const phase = phaseFor(useNow());
  const left = Math.max(window.height - others * scale, 110);
  const height = Math.round(Math.min(width * 0.8, left));
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={styles.frame}>
      <GladeScene
        width={width}
        height={height}
        phase={phase}
        areas={areas}
        spring={spring}
        flowers={[]}
        calm={calm}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { borderRadius: radius.card, overflow: "hidden" },
});
