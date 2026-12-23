/**
 * The picture, put together back to front. Units are those of VIEW in anchors.ts (780 x 560):
 * a phone sees the middle 390 of them, a tablet nearly all.
 */
import type { AreaId } from "@clearing/core";
import {
  hilltop,
  hilltopClosed,
  orchard,
  orchardClosed,
  pond,
  pondClosed,
  stream,
  streamClosed,
} from "./areas";
import {
  between,
  ovals,
  points,
  seeded,
  sized,
  wash,
  type Mark,
  type Oval,
  type Point,
  type Random,
  type Sized,
} from "./brush";
import { farWood, ground, mainPath } from "./land";
import { spring } from "./spring";
import type { Tone } from "./palette";
import { bush, fern, foliage, trunk, tufts, type Trunk } from "./wood";

const inBox =
  (x0: number, x1: number, y0: number, y1: number) =>
  (r: Random): Point => [between(r, x0, x1), between(r, y0, y1)];

/* ---------------------------------------------------------------- the trees that frame it */

const FRAME: Trunk[] = [
  {
    key: "beech",
    spine: points("206 354, 211 290, 207 210, 214 140, 222 60, 224 -30"),
    width: 34,
    depth: "middle",
    limbs: [
      {
        spine: points("212 158, 232 126, 250 92, 276 74, 304 58, 336 50"),
        width: 15,
      },
      {
        spine: points("262 84, 272 60, 292 38, 300 14"),
        width: 6,
      },
      {
        spine: points("290 66, 314 70, 334 80"),
        width: 3.5,
      },
      {
        spine: points("197 206, 186 162, 170 128, 150 116"),
        width: 11,
      },
    ],
  },
  {
    key: "ash",
    spine: points("576 340, 571 276, 574 200, 565 116, 562 -30"),
    width: 21,
    depth: "middle",
    limbs: [
      {
        spine: points("570 160, 554 126, 536 96, 514 74, 482 60"),
        width: 9,
      },
      {
        spine: points("532 92, 528 66, 514 40"),
        width: 4,
      },
      {
        spine: points("568 130, 590 100, 606 80"),
        width: 7,
      },
    ],
  },
];
const CROWN: Oval[] = ovals(
  "180 70 34 28, 212 34 40 30, 252 12 48 24, 290 34 36 20, 332 46 30 13, 226 84 32 18, 268 58 30 14, 320 12 36 16, 196 108 24 12, 336 82 14 7, 364 18 22 9, 606 70 32 28, 576 34 36 28, 540 14 40 22, 502 42 32 15, 474 58 22 9, 566 82 28 14, 528 62 26 12, 494 10 32 14, 452 14 18 8",
);

/** The wings: seen on a tablet, never on a phone. */
const WINGS: Trunk[] = [
  {
    key: "wing1",
    spine: points("128 318, 132 220, 126 120, 130 -30"),
    width: 17,
    depth: "middle",
  },
  {
    key: "wing2",
    spine: points("58 382, 50 280, 56 160, 46 -30"),
    width: 30,
    depth: "middle",
    limbs: [
      {
        spine: points("54 170, 84 120, 112 96"),
        width: 12,
      },
    ],
  },
  {
    key: "wing3",
    spine: points("654 324, 650 220, 656 120, 652 -30"),
    width: 16,
    depth: "middle",
  },
  {
    key: "wing4",
    spine: points("728 390, 734 280, 726 150, 732 -30"),
    width: 31,
    depth: "middle",
    limbs: [
      {
        spine: points("728 190, 700 130, 670 104"),
        width: 12,
      },
    ],
  },
];
const WING_CROWN: Oval[] = ovals(
  "20 40 50 40, 84 30 50 34, 140 40 40 30, 100 88 36 18, 30 104 36 20, 150 90 26 14, 644 36 44 32, 700 30 50 34, 760 44 44 40, 676 92 36 16, 750 108 34 18, 632 84 24 14",
);

function wings(): Mark[] {
  return [
    ...bush(
      ovals(
        "150 262 34 12, 96 264 36 14, 30 266 44 16, 640 264 40 13, 700 266 40 15, 760 268 40 16",
      ),
      "far",
      "wing hedge",
    ),
    ...WINGS.flatMap(trunk),
    ...foliage(WING_CROWN, "middle", "wing crown"),
  ];
}

/* ---------------------------------------------------------------- nearest of all */

const FERNS: readonly {
  phone: readonly Sized[];
  wings: readonly Sized[];
  leaf: Tone;
  rib: Tone;
}[] = [
  {
    phone: sized("196 548 78, 244 566 62, 586 548 76, 540 570 58"),
    wings: sized("120 540 96, 40 560 110, 660 540 96, 744 560 110"),
    leaf: "leafNear",
    rib: "shadeNear",
  },
  {
    phone: sized("214 580 74, 282 590 48, 566 584 72, 504 592 44"),
    wings: sized("166 580 86, 80 586 90, 616 582 86, 700 586 90"),
    leaf: "shadeNear",
    rib: "lightNear",
  },
];

function foreground(wide: boolean): Mark[] {
  const r = seeded("front");
  return [
    ...wash(
      points("-40 530, 120 512, 200 524, 246 546, 276 590, -40 590"),
      "leafNear",
      "front left",
      { layers: 3, opacity: 0.18, rim: 0 },
    ),
    ...wash(
      points("820 530, 660 512, 580 524, 540 548, 512 590, 820 590"),
      "leafNear",
      "front right",
      { layers: 3, opacity: 0.18, rim: 0 },
    ),
    {
      d: tufts(22, 26, inBox(180, 320, 546, 578), r) + tufts(22, 26, inBox(480, 600, 546, 578), r),
      fill: "leafNear",
      opacity: 0.6,
    },
    ...FERNS.flatMap(({ phone, wings: beyond, leaf, rib }): Mark[] => {
      const ferns = [...phone, ...(wide ? beyond : [])].map(([x, y, size]) =>
        fern(x, y, size, r, 5),
      );
      return [
        { d: ferns.map((f) => f.leaves).join(""), fill: leaf, opacity: 0.82 },
        { d: ferns.map((f) => f.ribs).join(""), edge: rib, edgeWidth: 0.7, edgeOpacity: 0.7 },
      ];
    }),
    {
      d: tufts(16, 34, inBox(190, 300, 566, 584), r) + tufts(16, 34, inBox(490, 590, 566, 584), r),
      fill: "shadeNear",
      opacity: 0.7,
    },
  ];
}

/* ---------------------------------------------------------------- all of it */

export interface Picture {
  /** The far wood. The air between the trees goes over it. */
  far: Mark[];
  /** The ground, and the hill and orchard that stand behind it. Light and shadow fall on it. */
  ground: Mark[];
  /** Everything from there to where visitors stand. */
  near: Mark[];
  /** In front of visitors. */
  front: Mark[];
}

export function picture(areas: readonly AreaId[], full: boolean, wide: boolean): Picture {
  const open = (area: AreaId) => areas.includes(area);
  return {
    far: farWood(wide, open("hilltop")),
    ground: [
      ...(open("orchard") ? orchard() : []),
      ...(open("hilltop") ? hilltop() : []),
      ...ground(wide),
      ...mainPath(),
    ],
    near: [
      ...(open("orchard") ? [] : orchardClosed()),
      ...(open("hilltop") ? [] : hilltopClosed()),
      ...(wide ? wings() : []),
      ...(open("stream") ? stream() : []),
      ...spring(full),
      ...FRAME.flatMap(trunk),
      ...foliage(CROWN, "middle", "crown"),
      ...(open("stream") ? [] : streamClosed()),
      ...(open("pond") ? pond() : pondClosed()),
    ],
    front: foreground(wide),
  };
}
