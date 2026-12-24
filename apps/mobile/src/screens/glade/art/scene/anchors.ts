/**
 * Where things go. All in the units of VIEW, so the same numbers work on any screen.
 *
 * The picture is 780 x 560 and is drawn to cover its box from the middle ("xMidYMid slice"):
 *  - a phone (390 x 560) sees x from 195 to 585;
 *  - a tablet (768 wide) sees nearly all of it;
 *  - a taller or a wider box loses the sides or the top and bottom.
 *
 * SAFE is the part to rely on. Every place below stays inside it, and all of SAFE shows whenever
 * the box is between 0.6 and 1.55 times as wide as it is tall. Below 0.6 the sides start to go.
 */
import type { AreaId } from "@clearing/core";

export const VIEW = { width: 780, height: 560 } as const;
export const SAFE = { left: 222, right: 558, top: 50, bottom: 530 } as const;

export interface Spot {
  /** Where it touches the ground, in the middle of its base. */
  x: number;
  y: number;
  /** How big things look there: 1 is nearest. */
  scale: number;
}
export interface VisitorPlace extends Spot {
  id: string;
  /** Which way to face, to look into the picture or at the water. */
  facing: "left" | "right";
  /** Only a place to stand once this part is open. */
  needs?: AreaId;
}
export type FlowerPatch = Spot;

/** The side of the square a thing or a visitor is drawn in at scale 1, in VIEW units. */
export const THING_SIZE = 62;
export const VISITOR_SIZE = 110;

/** The five spots for things, in the order of `Glade.spots`: all round the edge, none in the middle. */
export const SPOTS: readonly Spot[] = [
  { x: 306, y: 358, scale: 0.74 },
  { x: 466, y: 350, scale: 0.7 },
  { x: 276, y: 462, scale: 0.98 },
  { x: 512, y: 466, scale: 1 },
  { x: 488, y: 305, scale: 0.66 },
];

export const VISITOR_PLACES: readonly VisitorPlace[] = [
  { id: "left", x: 350, y: 430, scale: 0.88, facing: "right" },
  { id: "right", x: 440, y: 436, scale: 0.9, facing: "left" },
  { id: "spring", x: 420, y: 350, scale: 0.62, facing: "left" },
  { id: "front", x: 392, y: 526, scale: 1.08, facing: "right" },
  { id: "pond", x: 510, y: 418, scale: 0.86, facing: "right", needs: "pond" },
  { id: "stream", x: 284, y: 406, scale: 0.8, facing: "left", needs: "stream" },
  { id: "orchard", x: 300, y: 276, scale: 0.5, facing: "right", needs: "orchard" },
  { id: "hilltop", x: 500, y: 242, scale: 0.47, facing: "left", needs: "hilltop" },
];

/**
 * `flowers[].patch` is an index into this list. Flowers are part of the picture, so a thing or a
 * visitor is always drawn over them: no patch grows up in front of a spot.
 */
export const FLOWER_PATCHES: readonly FlowerPatch[] = [
  { x: 316, y: 400, scale: 0.85 },
  { x: 474, y: 520, scale: 1.15 },
  { x: 356, y: 352, scale: 0.64 },
  { x: 552, y: 440, scale: 0.9 },
  { x: 326, y: 522, scale: 1.12 },
  { x: 520, y: 332, scale: 0.62 },
];

/** Places a visitor can stand now, given the parts that are open. */
export const placesFor = (areas: readonly AreaId[]): VisitorPlace[] =>
  VISITOR_PLACES.filter((p) => !p.needs || areas.includes(p.needs));

/** How the picture sits in a box of `width` x `height`: multiply by `scale`, then add the offsets. */
export function fit(width: number, height: number) {
  const scale = Math.max(width / VIEW.width, height / VIEW.height);
  return { scale, left: (width - VIEW.width * scale) / 2, top: (height - VIEW.height * scale) / 2 };
}

/** A point in the picture, as a point on the screen. */
export function toScreen(point: { x: number; y: number }, width: number, height: number) {
  const { scale, left, top } = fit(width, height);
  return { x: left + point.x * scale, y: top + point.y * scale };
}

/** The smallest square a shaky finger can be asked to hit, in screen points. */
const TAP = 48;

/**
 * The square to draw a thing or a visitor in, in screen points, ready for an absolute style.
 * `base` is THING_SIZE or VISITOR_SIZE, times the visitor's own size if it has one. `feet` is how
 * far down its square the drawing stands: 1 is the bottom edge. Small ones need `reach` more
 * points on every side to be easy to tap.
 */
export function boxAt(spot: Spot, base: number, width: number, height: number, feet = 1) {
  const size = base * spot.scale * fit(width, height).scale;
  const { x, y } = toScreen(spot, width, height);
  return {
    left: x - size / 2,
    top: y - size * feet,
    size,
    reach: Math.max(0, (TAP - size) / 2),
  };
}
