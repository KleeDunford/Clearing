import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { useTheme } from "@/theme";
import { Art, decorative, lineWeight, once } from "./art";
import { deer } from "./deer";
import type { Drawing } from "./drawing";
import { fox } from "./fox";
import { hedgehog } from "./hedgehog";
import { heron } from "./heron";
import { otter } from "./otter";
import { owl } from "./owl";
import { TONES } from "./palette";
import { pen } from "./pen";
import type { Layer } from "./pen";
import { rabbit } from "./rabbit";
import { robin } from "./robin";
import { traveler } from "./traveler";

export const visitors = { robin, hedgehog, rabbit, heron, fox, owl, deer, otter, traveler };
export type VisitorArtId = keyof typeof visitors;
/** Whether there is a drawing for this id, which may come from a backup made by a newer app. */
export const isVisitor = (id: string): id is VisitorArtId => Object.keys(visitors).includes(id);
export type VisitorPose = "rest" | "talk";

/**
 * How big each visitor stands beside the others: multiply the scene's visitor size by this.
 * True to nature in order, but closer together, so a robin can still be seen beside a deer.
 */
export const VISITOR_SCALE: Record<VisitorArtId, number> = {
  robin: 0.36,
  hedgehog: 0.42,
  rabbit: 0.48,
  heron: 0.76,
  fox: 0.64,
  owl: 0.5,
  deer: 0.88,
  otter: 0.66,
  traveler: 1,
};

/** The whole character in one stack of layers. The last one is the closed eyes, for the blink. */
export function visitorLayers(
  id: VisitorArtId,
  {
    pose = "rest",
    light = "day",
    weight = 1,
    shadow = true,
    part,
  }: {
    pose?: VisitorPose;
    light?: keyof typeof TONES;
    weight?: number;
    shadow?: boolean;
    part?: number;
  } = {},
): Layer[] {
  const known: Drawing = visitors[id];
  const look = part === undefined || !known.at ? undefined : part;
  return once(`${id}/${look}/${pose}/${light}/${weight}/${shadow}`, () => {
    const drawing = look === undefined ? known : known.at!(look);
    const tone = TONES[light];
    const warp = pose === "talk" ? drawing.talk : undefined;
    const body = pen(tone, weight, warp);
    const [middle, half] = drawing.shadow;
    if (shadow) body.haze(middle + 2, 184, half * 1.15, half * 0.15, "ground", 0.55);
    drawing.draw(body);
    const lids = pen(tone, weight, warp);
    for (const [x, y, r, colour] of drawing.eyes) {
      lids.spot(x, y, r, r, colour);
      lids.ink(`${x - r},${y} ${x},${y + r * 0.45} ${x + r},${y - r * 0.1}`, 1.4);
    }
    return [...body.layers.filter((layer) => layer.marks.length), ...lids.layers];
  });
}

const turn = (degrees: number) => ({ transform: [{ rotate: `${degrees}deg` }] });
const blink = {
  "0%": { opacity: 0 },
  "95.5%": { opacity: 0 },
  "96.5%": { opacity: 1 },
  "98.5%": { opacity: 1 },
  "100%": { opacity: 0 },
};
/** An ear or a wing twitches twice, then rests. */
const twitch = (degrees: number) => ({
  "0%": turn(0),
  "3%": turn(degrees),
  "6%": turn(0),
  "9%": turn(degrees * 0.6),
  "13%": turn(0),
  "100%": turn(0),
});
/** A tail or a scarf swings slowly. */
const swing = (degrees: number) => ({ "0%": turn(0), "50%": turn(degrees), "100%": turn(0) });

export interface VisitorProps {
  id: VisitorArtId;
  /** Width and height of the box it is drawn in. The feet are at STANDS_AT. */
  size: number;
  facing?: "left" | "right";
  pose?: VisitorPose;
  /** Night: cooler and lower. */
  dim?: boolean;
  /** No movement. Follows the person's own setting unless it is given. */
  calm?: boolean;
  /** The part of their story they are at, which can change how they look. */
  part?: number;
}

/** A visitor in the glade. Decorative: give the button around it the label. */
export function Visitor({
  id,
  size,
  facing = "left",
  pose = "rest",
  dim = false,
  calm,
  part,
}: VisitorProps) {
  const theme = useTheme();
  const layers = visitorLayers(id, {
    pose,
    light: dim ? "dusk" : "day",
    weight: lineWeight(size),
    part,
  });
  const lids = layers.length - 1;
  const box = "0 0 200 200";
  const { sway, talk }: Drawing = visitors[id];
  // Everyone keeps their own time, so a glade full of visitors never blinks together.
  const pace = 5 + 0.7 * Object.keys(visitors).indexOf(id);

  const motion = (index: number) => {
    if (index === lids)
      return [styles.forever, { animationName: blink, animationDuration: `${pace}s` as const }];
    if (!sway || !layers[index]!.moving) return null;
    const [x, y] = pose === "talk" ? talk(...sway.pivot) : sway.pivot;
    return [
      styles.forever,
      {
        transformOrigin: [(x / 200) * size, (y / 200) * size, 0],
        animationName: sway.slow ? swing(sway.degrees) : twitch(sway.degrees),
        animationDuration: `${pace + 1.3}s` as const,
      },
    ];
  };

  return (
    <View
      {...decorative}
      style={[styles.box, { width: size, height: size }, facing === "right" && styles.flipped]}
    >
      {(calm ?? theme.calm) ? (
        <Art marks={layers.slice(0, lids).flatMap((layer) => layer.marks)} size={size} box={box} />
      ) : (
        layers.map(({ marks }, i) =>
          marks.length ? (
            <Animated.View key={i} style={[styles.layer, motion(i)]}>
              <Art marks={marks} size={size} box={box} />
            </Animated.View>
          ) : null,
        )
      )}
    </View>
  );
}

const styles = {
  ...StyleSheet.create({
    box: { pointerEvents: "none" },
    flipped: { transform: [{ scaleX: -1 }] },
    layer: { position: "absolute", top: 0, left: 0 },
  }),
  forever: { animationIterationCount: "infinite", animationTimingFunction: "ease-in-out" } as const,
};
