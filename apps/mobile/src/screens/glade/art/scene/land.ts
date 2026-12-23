/** The lie of the land: the far wood, the open ground, and the paths across it. */
import {
  along,
  between,
  dab,
  dot,
  leaf,
  many,
  oval,
  ovals,
  points,
  ribbon,
  seeded,
  wash,
  type Mark,
  type Point,
  type Random,
} from "./brush";
import type { Tone } from "./palette";
import { foliage, stems, tufts } from "./wood";

/** The middle of the open ground. Everything keeps clear of it. */
export const MIDDLE: Point = [400, 404];

/** A place on a ring round the open middle: 1 is its rim. */
const ring =
  (near: number, far: number) =>
  (r: Random): Point => {
    for (;;) {
      const a = r() * Math.PI * 2;
      const k = between(r, near, far);
      const [x, y] = [MIDDLE[0] + Math.cos(a) * 190 * k, MIDDLE[1] + Math.sin(a) * 128 * k];
      if (y > 276) return [x, y];
    }
  };

/* ---------------------------------------------------------------- the far wood */

/** Trunks far off, melting into the leaves above them. */
const farStems = (d: string, tone: Tone, top: number, opacity: number): Mark => ({
  d,
  fill: {
    down: [top, 262],
    stops: [
      [0, tone, 0],
      [0.35, tone, opacity],
      [1, tone, opacity],
    ],
  },
});

/** The top of a wood seen from a way off: round crowns, large and small, in three thin coats. */
function treetops(edge: readonly Point[], size: number, tone: Tone, r: Random): Mark[] {
  const height = (x: number) => {
    const i = Math.max(
      1,
      edge.findIndex((p) => p[0] >= x),
    );
    const [a, b] = [edge[i - 1]!, edge[i]!];
    return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
  };
  const [start, end] = [edge[0]![0], edge[edge.length - 1]![0]];
  return [0, 1, 2].map(() => {
    let x = start;
    let y = height(x);
    let d = `M${x} 270L${x} ${Math.round(y)}`;
    while (x < end) {
      const w = Math.min(size * between(r, 0.6, 1.7), end - x + 0.1);
      const next = height(Math.min(end, x + w)) + between(r, -4, 4);
      const h = w * between(r, 0.45, 0.8);
      d += `C${Math.round(x - w * 0.05)} ${Math.round(y - h)} ${Math.round(x + w * 1.05)} ${Math.round(next - h)} ${Math.round(x + w)} ${Math.round(next)}`;
      x += w;
      y = next;
    }
    return { d: `${d}L${Math.round(x)} 270Z`, fill: tone, opacity: 0.27 };
  });
}

/**
 * Two receding rows of trees. Where the light comes in they thin out to almost nothing. With the
 * hilltop open, the nearer row on the right is gone and the sky comes down behind the hill.
 */
export function farWood(wide: boolean, sky: boolean): Mark[] {
  const r = seeded("far wood");
  const row = (count: number, x0: number, x1: number, top: number, width: number) =>
    stems(count, x0, x1, top, 262, width, r);
  const [pale, left, right] = [
    row(39, 180, 610, 100, 4.5),
    row(11, 180, 352, 80, 7),
    row(9, 462, 610, 80, 7),
  ];
  return [
    ...treetops(
      points(
        "-40 70, 80 50, 200 66, 290 106, 350 150, 412 172, 470 150, 520 110, 600 70, 700 50, 820 70",
      ),
      22,
      "farther",
      r,
    ),
    farStems(
      pale + (wide ? row(16, 0, 180, 100, 4.5) + row(16, 610, 780, 100, 4.5) : ""),
      "far",
      130,
      0.75,
    ),
    ...foliage(
      ovals(
        "352 176 30 16, 384 192 24 10, 446 186 26 13, 476 166 30 18, 318 156 34 20, 506 146 32 22",
      ),
      "farthest",
      "far leaves",
    ),
    ...treetops(points("-40 80, 90 70, 200 94, 270 130, 316 176, 350 222"), 24, "far", r),
    ...(sky
      ? []
      : treetops(points("462 222, 490 176, 530 130, 600 94, 700 70, 820 80"), 24, "far", r)),
    farStems(
      left +
        (sky ? "" : right) +
        (wide ? row(11, 0, 180, 80, 7) + row(sky ? 0 : 11, 610, 780, 80, 7) : ""),
      "shadeFar",
      110,
      0.4,
    ),
  ];
}

/* ---------------------------------------------------------------- the open ground */

/**
 * Grass laid in from one side with the flat of the brush. Every stroke ends where it likes, and
 * none reaches the middle: leaving that nearly bare is what keeps the clearing open.
 */
function fromTheSide(side: -1 | 1, tone: Tone, opacity: number, reach: number): Mark {
  const r = seeded(`side ${side} ${reach}`);
  const count = 40;
  return {
    d: many(count, (i) => {
      const y = 266 + (i / count) ** 1.25 * 310;
      const down = (y - 250) / 330;
      const inward = reach * (1 - Math.sin(Math.min(1, down) * Math.PI) * 0.36);
      const length = 420 + inward + between(r, -24, 26);
      return leaf(
        MIDDLE[0] + side * 640,
        y,
        length,
        5 + down * 15 * between(r, 0.6, 1.2),
        (side > 0 ? Math.PI : 0) + between(r, -0.012, 0.012),
      );
    }),
    fill: tone,
    opacity,
  };
}

/** Loose flat strokes that follow the ground. */
function lying(tone: Tone, opacity: number, count: number, near: number): Mark {
  const r = seeded(`lying ${tone}`);
  const place = ring(near, near + 0.6);
  return {
    d: many(count, () => {
      const [x, y] = place(r);
      const w = between(r, 16, 60) * (0.4 + (y - 250) / 300);
      return leaf(x - w / 2, y, w, w * 0.07 + 1, between(r, -0.05, 0.05));
    }),
    fill: tone,
    opacity,
  };
}

export function ground(wide: boolean): Mark[] {
  const r = seeded("ground");
  return [
    { d: "M-20 256L800 256L800 580L-20 580Z", fill: "grass" },
    {
      d: "M190 238h420v340h-420z",
      fill: {
        stops: [
          [0, "grassLit", 1],
          [0.5, "grassLit", 0.85],
          [1, "grassLit", 0],
        ],
      },
    },
    ...([-1, 1] as const).flatMap((side) => [
      fromTheSide(side, "grassShade", 0.3, 112),
      fromTheSide(side, "grassShade", 0.34, 80),
      fromTheSide(side, "grassDeep", 0.26, 50),
      fromTheSide(side, "grassDeep", 0.3, 20),
    ]),
    // Where a wash of green ran toward the light and dried with an edge.
    ...wash(oval(262, 372, 92, 40, 10), "grassShade", "pool 1", {
      layers: 2,
      opacity: 0.07,
      rough: 0.35,
      rim: 0.12,
    }),
    ...wash(oval(556, 404, 96, 46, 10), "grassShade", "pool 2", {
      layers: 2,
      opacity: 0.07,
      rough: 0.35,
      rim: 0.12,
    }),
    ...wash(oval(372, 566, 200, 44, 12), "grassShade", "pool 3", {
      layers: 2,
      opacity: 0.14,
      rough: 0.35,
      rim: 0.12,
    }),
    // The bank at the foot of the far wood.
    ...wash(
      points(
        "-40 246, 180 250, 300 246, 400 251, 500 246, 610 250, 820 246, 820 270, 560 268, 470 270, 400 266, 330 272, 240 268, -40 270",
      ),
      "grassShade",
      "bank",
      { layers: 3, opacity: 0.32, rough: 0.12 },
    ),
    {
      d: tufts(
        wide ? 80 : 40,
        9,
        (q) => [between(q, wide ? 0 : 190, wide ? 780 : 590), between(q, 255, 268)],
        r,
      ),
      fill: "leafFar",
      opacity: 0.8,
    },
    lying("grassShade", 0.24, 40, 0.5),
    lying("grassDeep", 0.2, 46, 0.9),
    { d: tufts(46, 7, ring(0.55, 1.1), r), fill: "grassShade", opacity: 0.75 },
    { d: tufts(50, 11, ring(0.95, 1.45), r), fill: "grassDeep", opacity: 0.6 },
    // Daisies, no bigger than a dot.
    {
      d: many(54, () => {
        const [x, y] = ring(0.35, 1.05)(r);
        return dot(x, y, 0.5 + (y - 250) / 330);
      }),
      fill: "blossom",
      opacity: 0.95,
    },
    ...(wide
      ? [
          {
            d:
              tufts(44, 11, (q) => [between(q, 0, 170), between(q, 290, 520)], r) +
              tufts(44, 11, (q) => [between(q, 620, 780), between(q, 290, 520)], r),
            fill: "grassDeep",
            opacity: 0.5,
          } satisfies Mark,
        ]
      : []),
  ];
}

/* ---------------------------------------------------------------- paths */

/** A trodden way through the grass, `near` wide at its first point and `far` at its last. */
export function track(
  points: readonly Point[],
  near: number,
  far: number,
  key: string,
  opacity = 1,
): Mark[] {
  const r = seeded(key);
  const spine = along(points, 8);
  const size = (i: number) => (near - far) * (1 - i / spine.length) ** 1.4 + far;
  const anywhere = () => Math.floor(r() ** 1.5 * spine.length);
  const band = (k: number) =>
    ribbon(points, (t) => ((near - far) * (1 - t) ** 1.4 + far) * k * between(r, 0.8, 1.15), 18);
  return [
    { d: band(1.15), fill: "path", opacity: 0.35 * opacity },
    { d: band(0.8), fill: "path", opacity: 0.5 * opacity },
    {
      d: many(Math.round(spine.length * 1.1), () => {
        const i = anywhere();
        const w = size(i);
        return dab(
          spine[i]![0] + between(r, -0.42, 0.42) * w,
          spine[i]![1],
          w * between(r, 0.08, 0.3),
          w * 0.05 + 0.5,
          between(r, -0.2, 0.2),
        );
      }),
      fill: "pathShade",
      opacity: 0.4 * opacity,
    },
    {
      d: tufts(
        Math.round(spine.length * 0.7),
        5 + near * 0.05,
        () => {
          const i = anywhere();
          return [
            spine[i]![0] + (r() < 0.5 ? -1 : 1) * size(i) * between(r, 0.45, 0.62),
            spine[i]![1],
          ];
        },
        r,
      ),
      fill: "grassShade",
      opacity: 0.8,
    },
  ];
}

/** The way in, past the spring, and off into the light between the far trees. */
export const mainPath = () =>
  track(points("452 590, 430 530, 392 470, 396 410, 434 350, 446 300, 432 264"), 63, 9, "path");
