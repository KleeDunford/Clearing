/**
 * The Clearing: an open place in a wood, painted like a page of a nature notebook.
 *
 * paper.png lies over all of it: the tooth of the paper, pigment settled in the hollows, and the
 * edges where wet washes dried. One still picture does what filters would do, at no cost to a
 * slow phone. It was made from seeded noise by paper.py.
 *
 * It is a picture and nothing more. It takes no touches and is hidden from screen readers; what is
 * put over it (`children`: visitors and things, placed with the helpers in anchors.ts) can be
 * tapped and read out as usual. Children stand in front of the trees and behind the nearest ferns.
 */
import { useMemo, type ReactNode } from "react";
import { Image, StyleSheet, View } from "react-native";
import type { AreaId } from "@clearing/core";
import { useTheme } from "@/theme";
import { fit, VIEW } from "./anchors";
import type { Mark } from "./brush";
import { flowers as flowerMarks } from "./flowers";
import { AIR, EDGES, GROUND_LIGHT, PAPER, SKY } from "./light";
import { Air, Candlelight, Moving, WaterLight } from "./motion";
import { Painting } from "./painting";
import { PALETTES, type Phase } from "./palette";
import { picture, type Picture } from "./picture";
import { lamp } from "./spring";

export interface GladeSceneProps {
  width: number;
  height: number;
  phase: Phase;
  /** The parts that are open. "glade" is always there, named or not. */
  areas: readonly AreaId[];
  spring: "full" | "low";
  /** `patch` is an index into FLOWER_PATCHES. */
  flowers: readonly { kind: string; patch: number }[];
  /** No movement at all. */
  calm: boolean;
  children?: ReactNode;
}

const sky: Mark = {
  d: "M-20 -20h820v310h-820z",
  fill: {
    down: [0, 290],
    stops: [
      [0, "sky", 1],
      [1, "skyLow", 1],
    ],
  },
};

/**
 * In the dark look the page round the picture is nearly black, and a wood in daylight would sit in
 * it like a lit window. So the light is turned down there, and everybody in it with it.
 */
const VEIL: Record<Phase, number> = { dawn: 0.27, day: 0.27, dusk: 0.1, night: 0 };

/** Drawing the picture takes a moment, so the last one is kept for when the screen comes back. */
let kept: { key: string; picture: Picture } | null = null;
function drawn(areas: readonly AreaId[], full: boolean, wide: boolean): Picture {
  const key = [...new Set(areas)].sort().join() + full + wide;
  if (kept?.key !== key) kept = { key, picture: picture(areas, full, wide) };
  return kept.picture;
}

export function GladeScene({
  width,
  height,
  phase,
  areas,
  spring,
  flowers,
  calm,
  children,
}: GladeSceneProps) {
  const { isDark } = useTheme();
  const veil = isDark ? VEIL[phase] : 0;
  const { scale, left, top } = fit(width, height);
  // The trees at the far left and right are only drawn when the box is wide enough to show them.
  const wide = -left / scale < 186;
  const open = areas.join();
  const planted = JSON.stringify(flowers);

  const [back, front] = useMemo((): [Mark[], Mark[]] => {
    const p = drawn(open.split(","), spring === "full", wide);
    return [
      [
        sky,
        ...SKY[phase],
        ...p.far,
        ...AIR[phase],
        ...p.ground,
        ...GROUND_LIGHT[phase],
        ...p.near,
        ...flowerMarks(JSON.parse(planted) as GladeSceneProps["flowers"]),
        ...(phase === "dusk" || phase === "night" ? lamp() : []),
      ],
      [...p.front, ...EDGES[phase]],
    ];
  }, [open, planted, spring, wide, phase]);

  const scene = { width, height, palette: PALETTES[phase] };
  const box = useMemo(
    () => ({ x: -left / scale, y: -top / scale, width: width / scale, height: height / scale }),
    [left, top, scale, width, height],
  );
  const sheet = {
    left,
    top,
    width: VIEW.width * scale,
    height: VIEW.height * scale,
    opacity: PAPER[phase],
  };
  // Before the first layout there is nothing to draw on.
  if (!width || !height) return null;
  return (
    <Moving calm={calm}>
      <View style={[styles.scene, { width, height, backgroundColor: scene.palette.grass }]}>
        <Layer>
          <Painting {...scene} box={box} marks={back} />
          <WaterLight {...scene} areas={areas} spring={spring} />
          <Candlelight {...scene} phase={phase} />
        </Layer>
        {children}
        <Layer>
          <Painting {...scene} box={box} marks={front} />
          <Air {...scene} phase={phase} calm={calm} />
          <Image
            source={require("./paper.png")}
            style={[styles.paper, sheet]}
            resizeMode="stretch"
            fadeDuration={0}
          />
          {veil > 0 && <View style={[StyleSheet.absoluteFill, styles.veil, { opacity: veil }]} />}
        </Layer>
      </View>
    </Moving>
  );
}

/** Nothing in here can be touched or read out. */
function Layer({ children }: { children: ReactNode }) {
  return (
    <View style={[StyleSheet.absoluteFill, styles.layer]} aria-hidden>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { overflow: "hidden" },
  layer: { pointerEvents: "none" },
  paper: { position: "absolute" },
  veil: { backgroundColor: "#0C1F1B" },
});
