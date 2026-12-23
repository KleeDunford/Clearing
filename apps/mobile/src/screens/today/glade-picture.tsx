import type { Ms } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { useNow } from "@/data";
import { GladeScene } from "@/screens/glade/art/scene";
import type { GladePhase, GladeSceneProps } from "@/screens/glade/art/scene";
import { radius, size, useTheme } from "@/theme";
import { useRoom } from "./use-room";

/** The light for the hour: the same hours as the picture in the Clearing tab. */
function lightAt(now: Ms): GladePhase {
  const hour = new Date(now).getHours();
  if (hour < 5 || hour >= 21) return "night";
  if (hour < 8) return "dawn";
  return hour < 17 ? "day" : "dusk";
}
/** A bright picture would glare on the dark page. */
const DIM: Record<GladePhase, GladePhase> = {
  dawn: "dusk",
  day: "dusk",
  dusk: "night",
  night: "night",
};

/** The clearing at this time of day, as a picture to rest the eyes on. It says nothing and does nothing. */
export function GladePicture({
  areas = ["glade"],
  spring = "full",
  others,
}: Partial<Pick<GladeSceneProps, "areas" | "spring">> & {
  /** The height everything else on the screen needs. The picture gives way to it, down to a strip. */
  others: number;
}) {
  const { isDark, calm } = useTheme();
  const { scale } = useRoom();
  const window = useWindowDimensions();
  const [width, setWidth] = useState(Math.min(window.width - 44, size.page));
  const phase = lightAt(useNow());
  const left = Math.max(window.height - others * scale, 110);
  const height = Math.round(Math.min(width * 0.8, left));
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={styles.frame}>
      <GladeScene
        width={width}
        height={height}
        phase={isDark ? DIM[phase] : phase}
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
