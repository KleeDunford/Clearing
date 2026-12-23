import { dayPartFor } from "@clearing/core";
import type { DayPart } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { useNow } from "@/data";
import { GladeScene } from "@/screens/glade/art/scene";
import type { GladePhase, GladeSceneProps } from "@/screens/glade/art/scene";
import { radius, size, useTheme } from "@/theme";

const LIGHT: Record<DayPart, GladePhase> = {
  morning: "dawn",
  midday: "day",
  afternoon: "day",
  evening: "dusk",
  night: "night",
};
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
  share = 0.26,
}: Partial<Pick<GladeSceneProps, "areas" | "spring">> & {
  /** The most of the screen's height it may take: on a small phone it gives way to the words. */
  share?: number;
}) {
  const { isDark, calm } = useTheme();
  const window = useWindowDimensions();
  const [width, setWidth] = useState(Math.min(window.width - 44, size.page));
  const phase = LIGHT[dayPartFor(useNow())];
  const height = Math.round(Math.min(width * 0.8, window.height * share));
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
