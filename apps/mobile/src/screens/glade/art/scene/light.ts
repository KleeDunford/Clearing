/** What is different about each time of day beyond the paints: where the light is, and how strong. */
import {
  between,
  closed,
  dot,
  leaf,
  many,
  oval,
  points,
  polygon,
  ragged,
  seeded,
  sized,
  wash,
  type Mark,
  type Point,
  type Sized,
} from "./brush";
import type { Phase, Tone } from "./palette";
import { SPRING } from "./spring";

/* ---------------------------------------------------------------- kinds of light */

/** A soft round light with no edge. */
export const glow = (
  x: number,
  y: number,
  rx: number,
  ry: number,
  tone: Tone,
  strength: number,
): Mark => ({
  d: closed(oval(x, y, rx, ry, 12)),
  fill: {
    stops: [
      [0, tone, strength],
      [0.4, tone, strength * 0.5],
      [0.75, tone, strength * 0.12],
      [1, tone, 0],
    ],
  },
});

const mist = (y0: number, y1: number, strength: number, tone: Tone = "mist"): Mark => ({
  d: `M-20 ${y0}L800 ${y0}L800 ${y1}L-20 ${y1}Z`,
  fill: {
    down: [y0, y1],
    stops: [
      [0, tone, 0],
      [0.6, tone, strength],
      [1, tone, 0],
    ],
  },
});

/** Each beam three times, narrower and narrower, so its sides are soft. */
const beams = (list: readonly Point[][], strength: number): Mark[] =>
  [1, 0.72, 0.42].flatMap((k) =>
    list.map(([a, b, c, e]) => {
      const pull = (p: Point, q: Point): Point => [
        (p[0] + q[0]) / 2 + ((p[0] - q[0]) / 2) * k,
        (p[1] + q[1]) / 2 + ((p[1] - q[1]) / 2) * k,
      ];
      const beam = [pull(a!, b!), pull(b!, a!), pull(c!, e!), pull(e!, c!)];
      const ys = [a!, b!, c!, e!].map((p) => p[1]);
      const s = strength / 2.6;
      return {
        d: polygon(beam),
        fill: {
          down: [Math.min(...ys), Math.max(...ys)],
          stops: [
            [0, "sun", 0],
            [0.25, "sun", s],
            [1, "sun", 0],
          ],
        },
      } satisfies Mark;
    }),
  );

/**
 * Shadows of the framing trees, and of some that stand outside the picture. Each is laid with
 * loose strokes that follow the ground: close together for the trunk, broken up for the leaves.
 */
function shadows(dx: number, dy: number, opacity: number, feet: readonly Sized[]): Mark {
  const r = seeded("shadows");
  const turn = Math.atan2(dy, dx);
  const long = Math.hypot(dx, dy);
  return {
    d: feet
      .map(([x, y, w]) => {
        const stroke = (t: number, off: number, len: number, wide: number) =>
          leaf(x + dx * t, y + dy * t + off * w, len, wide, turn + between(r, -0.05, 0.05));
        return (
          many(12, (i) =>
            stroke(
              i * 0.05,
              between(r, -0.3, 0.3),
              long * between(r, 0.16, 0.28),
              w * between(r, 0.35, 0.8),
            ),
          ) +
          many(Math.round(w * 1.6), () =>
            stroke(
              between(r, 0.6, 1.05),
              between(r, -1.3, 1.3),
              between(r, 10, 38),
              between(r, 3, 8),
            ),
          )
        );
      })
      .join(""),
    fill: "shadow",
    opacity,
  };
}

/* ---------------------------------------------------------------- where it goes */

const night = seeded("stars");
const stars: Mark[] = [
  {
    d: many(46, () =>
      dot(between(night, 60, 720), between(night, 4, 150), between(night, 0.5, 1.2)),
    ),
    fill: "glint",
    opacity: 0.6,
  },
  glow(428, 66, 80, 80, "glint", 0.3),
  { d: dot(428, 66, 13), fill: "glint", opacity: 0.86 },
  {
    d:
      closed(ragged(oval(431, 63, 6.5, 4.6, 7), 0.3, 1, night)) +
      closed(ragged(oval(424, 70, 4.6, 3, 6), 0.3, 1, night)),
    fill: "mist",
    opacity: 0.13,
  },
];

/** Loose wet clouds, a little darker where they dried. */
const clouds = (tone: Tone, opacity: number): Mark[] => [
  ...wash(oval(352, 58, 74, 17, 9), tone, "cloud 1", { layers: 3, opacity, rough: 0.4, rim: 0.15 }),
  ...wash(oval(446, 112, 58, 12, 9), tone, "cloud 2", {
    layers: 3,
    opacity,
    rough: 0.4,
    rim: 0.15,
  }),
  ...wash(oval(440, 22, 60, 12, 9), tone, "cloud 3", { layers: 2, opacity, rough: 0.4, rim: 0.15 }),
];

/** In the sky, behind every tree. */
export const SKY: Record<Phase, Mark[]> = {
  dawn: clouds("cloud", 0.2),
  day: clouds("cloud", 0.22),
  dusk: clouds("cloud", 0.16),
  night: stars,
};

/** Over the far wood, before the ground: how much air there is between the trees. */
export const AIR: Record<Phase, Mark[]> = {
  dawn: [mist(110, 290, 0.75), glow(330, 216, 200, 110, "sun", 0.85)],
  day: [mist(120, 280, 0.45), glow(420, 190, 150, 100, "sun", 0.45)],
  dusk: [mist(120, 280, 0.4), glow(480, 212, 210, 110, "sun", 0.95)],
  night: [mist(170, 290, 0.3)],
};

const dapple = seeded("dapple");
/** On the grass, under everything that stands on it. */
export const GROUND_LIGHT: Record<Phase, Mark[]> = {
  dawn: [
    glow(330, 350, 190, 80, "sun", 0.4),
    shadows(400, 92, 0.15, sized("206 350 24, 130 312 12, 70 384 22, 40 440 20, 120 292 7")),
    mist(236, 330, 0.5),
  ],
  day: [
    shadows(-84, 30, 0.13, sized("206 352 30, 728 388 28, 656 324 14")),
    {
      d: many(26, () => {
        const side = dapple() < 0.5 ? -1 : 1;
        return leaf(
          400 + side * between(dapple, 130, 215),
          between(dapple, 300, 520),
          between(dapple, 9, 26),
          between(dapple, 2.5, 6),
          between(dapple, -0.15, 0.15),
        );
      }),
      fill: "sun",
      opacity: 0.55,
    },
  ],
  dusk: [
    glow(450, 350, 210, 90, "sun", 0.4),
    shadows(-440, 104, 0.2, sized("576 336 18, 656 316 12, 710 372 22, 760 424 20, 650 292 7")),
  ],
  night: [
    glow(SPRING[0] + 22, 372, 230, 150, "lamp", 0.34),
    glow(SPRING[0] + 22, 326, 130, 62, "lamp", 0.36),
  ],
};

const DOWN: Point[][] = [
  points("440 -10, 486 -10, 420 440, 312 440"),
  points("500 -10, 522 -10, 500 420, 444 420"),
  points("404 -10, 422 -10, 300 380, 262 380"),
];
/** Beams through the leaves. A layer of its own, so that it can breathe. */
export const BEAMS: Record<Phase, Mark[]> = {
  dawn: beams(
    [points("150 90, 150 150, 560 440, 640 350"), points("150 190, 150 214, 430 460, 520 420")],
    0.3,
  ),
  day: beams(DOWN, 0.34),
  dusk: beams(
    [points("650 90, 650 150, 220 440, 160 350"), points("650 190, 650 214, 350 460, 270 420")],
    0.32,
  ),
  night: [],
};

const evening = (strength: number): Mark[] => [
  glow(SPRING[0] + 27, SPRING[1] - 25, 74, 66, "lamp", strength * 0.8),
  glow(SPRING[0] + 27, SPRING[1] - 25, 22, 20, "lamp", strength),
];
/** Round the candle by the spring. */
export const LAMP: Record<Phase, Mark[]> = {
  dawn: [],
  day: [],
  dusk: evening(0.6),
  night: evening(0.72),
};

const corners = (tone: Tone, opacity: number): Mark => ({
  d: "M-20 -20h820v600h-820z",
  fill: {
    stops: [
      [0, tone, 0],
      [0.55, tone, 0],
      [1, tone, opacity],
    ],
  },
});
/** Last of all: the edges of the page settle back. */
export const EDGES: Record<Phase, Mark[]> = {
  dawn: [corners("shade", 0.3)],
  day: [corners("shade", 0.34)],
  dusk: [corners("shadeNear", 0.42)],
  night: [corners("shadeNear", 0.6)],
};

/** How much of the paper shows through the paint. */
export const PAPER: Record<Phase, number> = { dawn: 1, day: 1, dusk: 0.9, night: 0.45 };
