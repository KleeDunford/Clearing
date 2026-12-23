/**
 * The four parts that open. Closed, each is more of the wood, with a faint way in between the
 * trees. Open, the trees step back and there is something to see.
 */
import {
  along,
  between,
  blade,
  closed,
  dab,
  dot,
  leaf,
  line,
  many,
  ovals,
  points,
  ragged,
  ribbon,
  seeded,
  sides,
  sized,
  sketch,
  wash,
  type Mark,
  type Oval,
  type Point,
} from "./brush";
import { track } from "./land";
import { stones } from "./spring";
import { bush, fern, foliage, trunk, tufts, type Trunk } from "./wood";

/* ---------------------------------------------------------------- orchard, back left */

const ORCHARD_TREES = sized(
  "204 238 1.05, 246 228 0.8, 286 226 0.76, 322 230 0.7, 226 258 1.2, 276 254 1.08, 318 252 0.95, 160 244 1.1, 116 236 1, 70 246 1.15",
);

export function orchard(): Mark[] {
  const r = seeded("orchard");
  const leaves: Oval[] = [];
  let [wood, apples, shade] = ["", "", ""];
  for (const [x, y, s] of ORCHARD_TREES) {
    const lean = between(r, -4, 4) * s;
    const fork: Point = [x + lean, y - 17 * s];
    wood += ribbon([[x, y], [x + lean * 0.2, y - 8 * s], fork], (t) => 5 * s * (1.2 - 0.4 * t), 5);
    for (const [dx, dy] of points("-12 -14, 11 -16, 1 -20"))
      wood += ribbon(
        [
          fork,
          [fork[0] + dx * 0.5 * s, fork[1] + dy * 0.6 * s],
          [fork[0] + dx * s, fork[1] + dy * s],
        ],
        (t) => 2.6 * s * (1 - 0.6 * t),
        6,
      );
    const crown: Oval[] = [
      [x + lean - 11 * s, y - 27 * s, 12 * s, 9 * s],
      [x + lean + 10 * s, y - 28 * s, 12 * s, 9 * s],
      [x + lean, y - 37 * s, 14 * s, 10 * s],
    ];
    leaves.push(...crown);
    for (const [ox, oy, rx, ry] of crown)
      apples += many(2, () =>
        dot(ox + between(r, -0.75, 0.75) * rx, oy + between(r, -0.1, 0.85) * ry, 1.25 * s),
      );
    apples += many(2, () => dot(x + between(r, -16, 16) * s, y + between(r, 1, 5), 1.1 * s));
    shade += leaf(x - 20 * s, y + 2, 40 * s, 5 * s, 0);
  }
  const lawn = closed(
    points("-40 236, 60 212, 170 203, 260 206, 320 222, 372 246, 420 264, 300 272, -40 272"),
  );
  return [
    { d: lawn, fill: "grass", edge: "grassShade", edgeWidth: 0.8, edgeOpacity: 0.5 },
    {
      d: lawn,
      fill: {
        down: [204, 262],
        stops: [
          [0, "grassLit", 0.8],
          [1, "grassLit", 0.1],
        ],
      },
    },
    { d: shade, fill: "grassDeep", opacity: 0.4 },
    { d: wood, fill: "barkShade", opacity: 0.8 },
    ...foliage(leaves, "orchard", "orchard leaves", 1.7),
    { d: apples, fill: "fruit", opacity: 0.95 },
    // A ladder somebody left against the nearest tree.
    {
      d:
        line(points("236 264, 231 226")) +
        line(points("243 263, 235 225")) +
        many(5, (i) =>
          line([
            [235.2 - i * 0.95, 257 - i * 7],
            [241.4 - i * 1.4, 256.5 - i * 7],
          ]),
        ),
      edge: "barkShade",
      edgeWidth: 1.2,
      edgeOpacity: 0.95,
    },
    ...track(points("352 290, 330 276, 300 264, 262 244"), 11, 5, "orchard path"),
  ];
}

const WEST: Trunk[] = [
  {
    key: "w1",
    spine: points("303 262, 304 210, 300 150, 305 90"),
    width: 8,
    depth: "far",
  },
  {
    key: "w2",
    spine: points("258 268, 255 200, 261 130, 255 40"),
    width: 12,
    depth: "far",
    limbs: [
      {
        spine: points("258 160, 276 132, 294 118"),
        width: 5,
      },
    ],
  },
  {
    key: "w3",
    spine: points("236 263, 239 200, 234 40"),
    width: 7,
    depth: "far",
  },
  {
    key: "w4",
    spine: points("326 262, 325 215, 329 112"),
    width: 5,
    depth: "far",
  },
];
export const orchardClosed = (): Mark[] => [
  ...track(points("352 290, 330 276, 296 268, 280 258"), 10, 5, "orchard hint", 0.95),
  ...WEST.flatMap(trunk),
  ...foliage(
    ovals("232 128 36 26, 272 114 36 24, 306 128 28 18, 254 84 50 26, 296 96 34 18, 328 114 20 13"),
    "far",
    "west",
  ),
  ...bush(ovals("212 260 34 15, 246 262 20 10, 306 263 24 7, 338 260 18 5"), "far", "west hedge"),
];

/* ---------------------------------------------------------------- hilltop, back right */

export function hilltop(): Mark[] {
  const r = seeded("hill");
  const top: Point[] = points(
    "420 262, 444 248, 468 226, 492 203, 518 189, 546 185, 582 192, 624 197, 690 206, 820 216",
  );
  const slope = closed([...top, [820, 272], [420, 272]]);
  return [
    ...wash(
      points("430 250, 470 214, 540 196, 620 206, 700 188, 820 196, 820 270, 430 270"),
      "farther",
      "ridge",
      { layers: 2, opacity: 0.4 },
    ),
    { d: slope, fill: "grass" },
    {
      d: slope,
      fill: {
        down: [185, 262],
        stops: [
          [0, "grassLit", 0.7],
          [1, "grassLit", 0],
        ],
      },
    },
    ...wash(
      points("566 190, 630 202, 720 214, 820 222, 820 272, 556 272, 590 246, 582 214"),
      "grassShade",
      "hill shade",
      { layers: 3, opacity: 0.26 },
    ),
    {
      d: many(46, () => {
        const x = between(r, 440, 690);
        const y = between(r, 196, 258);
        return y < 270 - (x - 420) * 0.75
          ? ""
          : dab(
              x,
              y,
              between(r, 8, 22),
              1.6,
              x < 530 ? between(r, -0.7, -0.3) : between(r, 0, 0.25),
            );
      }),
      fill: "grassShade",
      opacity: 0.6,
    },
    { d: sketch(along(top, 10), 0.8, r), fill: "ink", opacity: 0.5 },
    ...track(
      points("446 296, 458 270, 486 254, 522 240, 528 224, 508 214, 514 200, 532 188"),
      13,
      4,
      "hill path",
      1.5,
    ),
    {
      d:
        ribbon(points("531 190, 529 172, 533 158, 531 140"), (t) => 5 * (1.3 - 0.7 * t), 8) +
        ribbon(points("531 170, 520 156, 514 148"), (t) => 2.4 - t, 6) +
        ribbon(points("532 164, 543 154, 549 146"), (t) => 2.2 - t, 6),
      fill: "barkShade",
      opacity: 0.85,
    },
    ...foliage(
      ovals("515 146 13 9, 531 132 16 11, 547 145 14 9, 531 147 13 8"),
      "orchard",
      "hill tree",
      1.6,
    ),
    {
      d: tufts(
        20,
        6,
        (q) => {
          const p = along(top, 9);
          return p[3 + Math.floor(q() * (p.length - 6))]!;
        },
        r,
      ),
      fill: "grassDeep",
      opacity: 0.7,
    },
  ];
}

const EAST: Trunk[] = [
  {
    key: "e1",
    spine: points("488 262, 486 210, 491 150, 487 96"),
    width: 8,
    depth: "far",
  },
  {
    key: "e2",
    spine: points("528 269, 531 200, 525 140, 532 40"),
    width: 12,
    depth: "far",
    limbs: [
      {
        spine: points("527 156, 508 130, 494 120"),
        width: 5,
      },
    ],
  },
  {
    key: "e3",
    spine: points("548 262, 546 200, 550 60"),
    width: 6,
    depth: "far",
  },
  {
    key: "e4",
    spine: points("469 261, 470 220, 466 124"),
    width: 5,
    depth: "far",
  },
];
export const hilltopClosed = (): Mark[] => [
  ...track(points("448 292, 466 274, 498 266, 510 257"), 10, 5, "hill hint", 0.95),
  ...EAST.flatMap(trunk),
  ...foliage(
    ovals("548 124 36 26, 512 118 34 22, 468 136 16 11, 480 130 26 17, 530 84 46 26, 492 98 30 16"),
    "far",
    "east",
  ),
  ...bush(ovals("474 261 18 5, 492 263 14 6, 540 262 24 9, 570 261 34 15"), "far", "east hedge"),
];

/* ---------------------------------------------------------------- water, shared */

/**
 * Still or running water: a damp bank, a pale wash that has pooled at its edges, darker and
 * lighter streaks that follow the water, and a few broken pen lines.
 */
function water(
  bank: string,
  shape: string,
  streaks: (count: number, reach: number) => string,
): Mark[] {
  return [
    { d: bank, fill: "grassDeep", opacity: 0.32 },
    { d: shape, fill: "water", edge: "waterDeep", edgeWidth: 1.8, edgeOpacity: 0.55 },
    { d: streaks(46, 1), fill: "waterDeep", opacity: 0.32 },
    { d: streaks(20, 0.5), fill: "waterDeep", opacity: 0.3 },
    { d: streaks(18, 0.6), fill: "glint", opacity: 0.5 },
  ];
}

/** Reeds and bulrushes growing out of (x, y). */
function reeds(x: number, y: number, h: number, count: number, key: string): Mark[] {
  const r = seeded(key);
  let heads = "";
  let stalks = "";
  for (let i = 0; i < Math.ceil(count / 3); i++) {
    const rx = x + between(r, -count * 1.5, count * 1.5);
    const [tx, ty] = [rx + between(r, -5, 5), y - h * between(r, 0.8, 1.1)];
    stalks += line([
      [rx, y],
      [tx, ty],
    ]);
    heads += ribbon(
      [
        [tx, ty + 9],
        [tx, ty],
      ],
      () => 3,
      4,
    );
  }
  return [
    {
      d: many(count * 4, () =>
        blade(
          x + between(r, -count * 2, count * 2),
          y + between(r, -2, 4),
          h * between(r, 0.4, 1.05),
          between(r, -9, 9),
          1.7,
        ),
      ),
      fill: "leaf",
      opacity: 0.85,
    },
    { d: stalks, edge: "shade", edgeWidth: 0.9 },
    { d: heads, fill: "barkShade" },
  ];
}

/* ---------------------------------------------------------------- stream, front left */

const STREAM: Point[] = points(
  "352 312, 322 312, 292 318, 264 340, 250 376, 238 420, 212 466, 168 512, 110 552, 40 590",
);
const streamWidth = (t: number) => 7 + 44 * t ** 1.3;

export function stream(): Mark[] {
  const r = seeded("stream");
  const [left, right] = sides(STREAM, streamWidth, 16);
  const spine = along(STREAM, 9);
  const streak = (reach: number) => {
    const i = 1 + Math.floor(r() * (spine.length - 4));
    const w = streamWidth(i / spine.length);
    const side = between(r, -1, 1);
    const [[x, y], [x2, y2]] = [spine[i]!, spine[i + 1]!];
    // Dark streaks keep to the banks, light ones to the middle.
    const k = reach === 1 ? Math.sign(side) * between(r, 0.28, 0.44) * w : side * reach * w * 0.4;
    return leaf(x + k, y, w * between(r, 0.5, 1.1) + 5, w * 0.07 + 0.5, Math.atan2(y2 - y, x2 - x));
  };
  return [
    ...water(
      ribbon(STREAM, (t) => streamWidth(t) * between(r, 1.15, 1.45) + 3, 16),
      ribbon(STREAM, (t) => streamWidth(t) * between(r, 0.86, 1.14), 16),
      (count, reach) => many(count, () => streak(reach)),
    ),
    { d: sketch(left, 0.8, r, 3) + sketch(right, 0.8, r, 3), fill: "ink", opacity: 0.5 },
    ...stones(
      ovals(
        "262 344 7 4.5, 234 372 9 6, 226 392 8 5, 244 398 10 4.5, 236 408 10 4.5, 222 416 8 4.5, 256 414 8 5.5, 196 462 12 7, 232 462 9 6, 302 324 6 4",
      ),
      "stream stones",
    ),
    {
      d: tufts(
        40,
        12,
        () => {
          const side = r() < 0.6 ? left : right;
          const [x, y] = side[Math.floor(r() * side.length)]!;
          return [x + between(r, -3, 3), y + between(r, 0, 4)];
        },
        r,
      ),
      fill: "grassDeep",
      opacity: 0.85,
    },
    ...reeds(206, 440, 38, 9, "stream reeds"),
  ];
}

/** Closed: a hazel and some fern where the water will be. */
export function streamClosed(): Mark[] {
  const f = [
    fern(222, 420, 40, seeded("sc1"), 6),
    fern(256, 402, 26, seeded("sc2"), 6),
    fern(196, 446, 50, seeded("sc3"), 6),
  ];
  return [
    ...track(points("300 372, 276 362, 252 352, 238 340"), 12, 6, "stream hint", 0.95),
    ...[-14, -4, 5, 13].flatMap((lean, i) =>
      trunk({
        key: `hazel${i}`,
        spine: [
          [236 + i * 3, 396],
          [236 + i * 3 + lean * 0.4, 360],
          [238 + lean * 1.6, 300 + Math.abs(lean)],
        ],
        width: 4.4,
        depth: "middle",
      }),
    ),
    ...foliage(
      ovals("222 322 24 17, 252 314 22 15, 238 296 24 13, 214 346 16 10"),
      "middle",
      "hazel",
    ),
    ...bush(ovals("206 410 26 15, 178 424 30 18, 238 404 18 9"), "middle", "stream bush"),
    { d: f.map((x) => x.leaves).join(""), fill: "leaf", opacity: 0.9 },
    { d: f.map((x) => x.ribs).join(""), edge: "shade", edgeWidth: 0.6, edgeOpacity: 0.7 },
  ];
}

/* ---------------------------------------------------------------- pond, front right */

const SHORE: Point[] = points(
  "468 386, 478 367, 506 357, 540 360, 574 353, 614 357, 634 374, 624 394, 590 401, 556 398, 524 407, 488 402",
);
const POND: Oval = [550, 379, 80, 24];

export function pond(): Mark[] {
  const r = seeded("pond");
  const [x, y, rx, ry] = POND;
  const shore = ragged(SHORE, 0.1, 1, r);
  const bank = shore.map(([a, b]): Point => [x + (a - x) * 1.05, y + (b - y) * 1.14 + 1]);
  const pads = sized("506 384 8, 519 391 10, 534 386 7, 586 390 9, 600 383 7, 562 393 7");
  return [
    ...water(closed(bank), closed(shore), (count, reach) =>
      many(count, () => {
        const a = r() * Math.PI * 2;
        const k = reach === 1 ? between(r, 0.74, 0.86) : between(r, 0, 0.7);
        const w = between(r, 10, 30);
        return leaf(
          x + Math.cos(a) * rx * k - w / 2,
          y + Math.sin(a) * ry * k,
          w,
          1.7,
          between(r, -0.04, 0.04),
        );
      }),
    ),
    { d: sketch([...shore, shore[0]!], 0.8, r, 3), fill: "ink", opacity: 0.5 },
    // The trees behind, upside down in the water.
    {
      d: many(7, (i) =>
        leaf(
          x - 50 + i * 16 + between(r, -4, 4),
          y - ry * 0.8,
          between(r, 12, 26),
          between(r, 3, 6),
          Math.PI / 2,
        ),
      ),
      fill: "waterDeep",
      opacity: 0.35,
    },
    {
      d: pads
        .map(
          ([a, b, s]) =>
            `M${a} ${b}L${a + s} ${b - s * 0.18}A${s} ${s * 0.36} 0 1 1 ${a + s * 0.7} ${b - s * 0.28}Z`,
        )
        .join(""),
      fill: "leaf",
      edge: "ink",
      edgeWidth: 0.6,
      edgeOpacity: 0.7,
    },
    {
      d: [pads[1]!, pads[3]!]
        .map(([a, b]) => many(6, (i) => leaf(a - 1, b - 1.5, 5.4, 1.5, -2.9 + i * 0.53)))
        .join(""),
      fill: "blossom",
      edge: "ink",
      edgeWidth: 0.35,
      edgeOpacity: 0.6,
    },
    ...stones(ovals("474 385 8 5, 486 394 10 5.5, 548 406 11 5.5, 610 398 12 6"), "pond stones"),
    ...reeds(598, 366, 44, 10, "pond reeds"),
    ...reeds(500, 364, 22, 5, "pond reeds 2"),
    {
      d: tufts(
        34,
        12,
        (q) => {
          const a = q() * Math.PI * 2;
          return [x + Math.cos(a) * rx * 1.03, y + Math.sin(a) * ry * 1.03 + 3];
        },
        r,
      ),
      fill: "grassDeep",
      opacity: 0.85,
    },
  ];
}

/** Closed: two young birches in a drift of bramble. */
export function pondClosed(): Mark[] {
  const r = seeded("birch marks");
  const f = [fern(520, 418, 30, seeded("pc1"), 6), fern(572, 432, 44, seeded("pc2"), 6)];
  return [
    ...track(points("486 380, 508 370, 532 362, 546 352"), 12, 6, "pond hint", 0.95),
    ...trunk({
      key: "birch1",
      spine: points("536 398, 538 350, 534 300, 538 250"),
      width: 6.5,
      depth: "middle",
    }),
    ...trunk({
      key: "birch2",
      spine: points("558 408, 554 350, 560 290, 556 240"),
      width: 7.5,
      depth: "middle",
    }),
    {
      d: many(26, (i) => {
        const y = 262 + i * 5.4;
        const [x, w] = i % 2 ? [536, 5] : [557, 6];
        return dab(x + between(r, -w * 0.5, 0), y, between(r, 1.5, w * 0.7), 1.1, 0);
      }),
      fill: "ink",
      opacity: 0.6,
    },
    ...foliage(
      ovals("528 286 20 15, 552 268 24 17, 574 292 18 14, 540 312 16 9"),
      "middle",
      "birch",
    ),
    ...bush(
      ovals("548 408 26 13, 580 402 28 18, 610 414 32 20, 522 410 14 7"),
      "middle",
      "pond bush",
    ),
    { d: f.map((x) => x.leaves).join(""), fill: "leaf", opacity: 0.9 },
    { d: f.map((x) => x.ribs).join(""), edge: "shade", edgeWidth: 0.6, edgeOpacity: 0.7 },
  ];
}
