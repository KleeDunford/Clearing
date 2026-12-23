/**
 * The few things that move. Each is a small still painting inside an animated view, so a frame
 * only ever changes a position or an opacity and the phone never has to draw a path again.
 *
 * One clock drives them all. It takes a minute to go round, and everything repeats a whole number
 * of times in that minute, so there is no jump when it starts again. When `calm` is on the clock
 * is not started: light and water stay as they are and no leaves fall.
 */
import { createContext, memo, useContext, useEffect, type ReactNode } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import type { AreaId } from "@clearing/core";
import { fit } from "./anchors";
import { closed, dot, leaf, line, oval, sized, type Mark, type Sized } from "./brush";
import { BEAMS, LAMP } from "./light";
import type { Palette, Phase } from "./palette";
import { Painting, type Box } from "./painting";
import { SPRING } from "./spring";

const MINUTE = 60_000;
const TURN = Math.PI * 2;

const Clock = createContext<SharedValue<number> | null>(null);

/** Starts the clock for everything inside, unless `calm`. */
export function Moving({ calm, children }: { calm: boolean; children: ReactNode }) {
  const clock = useSharedValue(0);
  useEffect(() => {
    if (calm) return;
    clock.value = 0;
    clock.value = withRepeat(withTiming(1, { duration: MINUTE, easing: Easing.linear }), -1);
    return () => cancelAnimation(clock);
  }, [calm, clock]);
  return <Clock value={calm ? null : clock}>{children}</Clock>;
}

interface Scene {
  width: number;
  height: number;
  palette: Palette;
}

/** How a sprite moves, from 0 to 1 through the minute. Runs on the UI thread. */
type Move =
  | { kind: "breathe"; times: number; from: number; low: number; sway?: number }
  | { kind: "wander"; times: number; from: number; reach: number }
  | { kind: "fall"; times: number; from: number; drift: number; drop: number };

/** What it looks like at one moment. `s` turns VIEW units into screen points. */
function pose(move: Move, t: number, s: number) {
  "worklet";
  const at = t * move.times + move.from;
  const wave = Math.sin(at * TURN);
  if (move.kind === "breathe")
    return {
      opacity: move.low + (1 - move.low) * (0.5 + 0.5 * wave),
      transform: [
        { translateX: (move.sway ?? 0) * s * wave },
        { translateY: 0 },
        { rotate: "0deg" },
      ],
    };
  if (move.kind === "wander")
    return {
      opacity: 0.25 + 0.75 * Math.max(0, Math.sin(at * TURN * 3 + 1)),
      transform: [
        { translateX: move.reach * s * wave },
        { translateY: move.reach * 0.7 * s * Math.sin(at * TURN * 2 + 0.8) },
        { rotate: "0deg" },
      ],
    };
  // Falls for the first two thirds of its turn, then waits out of sight.
  const down = Math.min(1, (at - Math.floor(at)) * 1.5);
  return {
    opacity: Math.min(1, down * 8, (1 - down) * 8),
    transform: [
      { translateX: s * (move.drift * down + 16 * Math.sin(down * TURN * 1.6)) },
      { translateY: s * move.drop * down },
      { rotate: `${Math.round(50 * Math.sin(down * TURN * 1.6 + 1) + 120 * down)}deg` },
    ],
  };
}

const STILL = {
  opacity: 1,
  transform: [{ translateX: 0 }, { translateY: 0 }, { rotate: "0deg" }],
};

const Sprite = memo(function Sprite({
  box,
  marks,
  move,
  width,
  height,
  palette,
}: Scene & { box: Box; marks: readonly Mark[]; move: Move }) {
  const { scale, left, top } = fit(width, height);
  const place = {
    left: left + box.x * scale,
    top: top + box.y * scale,
    width: box.width * scale,
    height: box.height * scale,
  };
  const painting = (
    <Painting marks={marks} palette={palette} box={box} width={place.width} height={place.height} />
  );
  const clock = useContext(Clock);
  const style = useAnimatedStyle(() => (clock ? pose(move, clock.value, scale) : STILL));
  return <Animated.View style={[styles.sprite, place, style]}>{painting}</Animated.View>;
});

/* ---------------------------------------------------------------- water */

const glints = (list: readonly Sized[]): Mark[] => [
  {
    d: list.map(([x, y, len]) => leaf(x - len / 2, y, len, 1.5, 0)).join(""),
    fill: "glint",
    opacity: 0.9,
  },
];
const [SX, SY] = SPRING;
const GLINTS: { box: Box; marks: Mark[]; when: AreaId | "full" | "low"; move: Move }[] = [
  {
    when: "full",
    box: { x: SX - 40, y: SY - 12, width: 80, height: 24 },
    marks: glints([
      [SX - 20, SY - 3, 15],
      [SX + 14, SY - 1, 19],
      [SX - 2, SY + 3, 9],
    ]),
    move: { kind: "breathe", times: 12, from: 0, low: 0.15, sway: 1.5 },
  },
  {
    when: "full",
    box: { x: SX - 40, y: SY - 12, width: 80, height: 40 },
    marks: glints([
      [SX + 3, SY - 5, 13],
      [SX - 26, SY + 2, 9],
      [SX + 26, SY + 3, 8],
      [SX - 13, SY + 17, 12],
    ]),
    move: { kind: "breathe", times: 12, from: 0.5, low: 0.1, sway: 1.5 },
  },
  // Low, the water is still: one line of sky in it, hardly changing.
  {
    when: "low",
    box: { x: SX - 40, y: SY - 6, width: 80, height: 20 },
    marks: glints([[SX - 2, SY + 4, 20]]),
    move: { kind: "breathe", times: 6, from: 0, low: 0.6 },
  },
  {
    when: "stream",
    box: { x: 190, y: 306, width: 150, height: 180 },
    marks: glints([
      [318, 313, 9],
      [262, 346, 9],
      [246, 384, 11],
      [240, 424, 12],
      [214, 462, 16],
    ]),
    move: { kind: "breathe", times: 10, from: 0.2, low: 0.1, sway: 2 },
  },
  {
    when: "pond",
    box: { x: 470, y: 354, width: 160, height: 50 },
    marks: glints([
      [528, 371, 24],
      [566, 366, 18],
      [548, 379, 12],
      [602, 372, 14],
    ]),
    move: { kind: "breathe", times: 8, from: 0.7, low: 0.1, sway: 2 },
  },
];

export function WaterLight({
  areas,
  spring,
  ...scene
}: Scene & { areas: readonly AreaId[]; spring: "full" | "low" }) {
  return GLINTS.filter(({ when }) => when === spring || areas.includes(when)).map((g, i) => (
    <Sprite key={i} {...scene} {...g} />
  ));
}

/* ---------------------------------------------------------------- the candle */

const CANDLE = {
  box: { x: SX - 60, y: SY - 100, width: 180, height: 150 },
  move: { kind: "breathe", times: 14, from: 0, low: 0.8 },
} as const;

export function Candlelight({ phase, ...scene }: Scene & { phase: Phase }) {
  return LAMP[phase].length ? <Sprite {...scene} {...CANDLE} marks={LAMP[phase]} /> : null;
}

/* ---------------------------------------------------------------- sunbeams, leaves, fireflies */

interface Drifter {
  box: Box;
  marks: Mark[];
  move: Move;
}

const fallingLeaf = (x: number, y: number, from: number, drift: number, drop: number): Drifter => ({
  box: { x: x - 8, y: y - 8, width: 16, height: 16 },
  marks: [
    { d: leaf(x - 5, y, 11, 3.6, 0), fill: "light", edge: "ink", edgeWidth: 0.5, edgeOpacity: 0.6 },
    {
      d: line([
        [x - 6.5, y],
        [x + 4, y],
      ]),
      edge: "ink",
      edgeWidth: 0.4,
      edgeOpacity: 0.5,
    },
  ],
  move: { kind: "fall", times: 2, from, drift, drop },
});
const LEAVES = [
  fallingLeaf(310, 70, 0.1, 70, 330),
  fallingLeaf(500, 62, 0.45, -80, 360),
  fallingLeaf(250, 104, 0.8, 40, 300),
];

const FIREFLIES = sized(
  "286 316 0, 338 392 0.3, 452 268 0.55, 508 396 0.8, 418 452 0.15, 262 446 0.65, 534 300 0.42, 366 232 0.9",
).map(([x, y, from]): Drifter => ({
  box: { x: x - 11, y: y - 11, width: 22, height: 22 },
  marks: [
    {
      d: closed(oval(x, y, 11, 11, 10)),
      fill: {
        stops: [
          [0, "lamp", 0.75],
          [0.35, "lamp", 0.28],
          [1, "lamp", 0],
        ],
      },
    },
    { d: dot(x, y, 1.8), fill: "glint" },
  ],
  move: { kind: "wander", times: 2, from, reach: 13 },
}));

const SUN = {
  box: { x: 100, y: -10, width: 600, height: 480 },
  move: { kind: "breathe", times: 5, from: 0.25, low: 0.62, sway: 5 },
} as const;

/** By night, fireflies. By day, beams through the leaves, and now and then a leaf coming down. */
export function Air({ phase, calm, ...scene }: Scene & { phase: Phase; calm: boolean }) {
  if (phase === "night") return FIREFLIES.map((f, i) => <Sprite key={i} {...scene} {...f} />);
  return (
    <>
      <Sprite {...scene} {...SUN} marks={BEAMS[phase]} />
      {!calm && LEAVES.map((l, i) => <Sprite key={i} {...scene} {...l} />)}
    </>
  );
}

const styles = StyleSheet.create({ sprite: { position: "absolute" } });
