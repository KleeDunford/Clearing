/**
 * The look-back's own drawings, in the same hand as the margin drawings: the kind of day it was,
 * as weather, and the spring. How to read a path: see components/art/ink.ts.
 */
import type { Reflection } from "@clearing/core";
import type { Drawing } from "@/components/art";
import { oval } from "@/components/art/ink";

const cloud =
  (x: number, y: number) =>
  ([dx, dy]: readonly [number, number]) =>
    `${x + dx} ${y + dy}`;
const CLOUD = [
  [0, 0], [-12, -3], [-15, -15], [-5, -23], [4, -23], [6, -38], [20, -46], [34, -42], [41, -32],
  [54, -36], [66, -28], [67, -17], [77, -15], [80, -4], [70, 0],
] as const; // prettier-ignore
/** A cloud with its flat underside starting at this point. */
const cloudAt = (x: number, y: number) =>
  `M${cloud(x, y)(CLOUD[0])}R${CLOUD.slice(1).map(cloud(x, y)).join(" ")}Z`;

/** A day is like weather: nobody's fault, and never the same for long. */
export const weather: Record<NonNullable<Reflection["dayRating"]>, Drawing> = {
  1: {
    wash: [
      ["sky", cloudAt(26, 70)],
      ["stone", cloudAt(30, 72), 0.8],
    ],
    line: cloudAt(26, 68) + "M34 80L28 96M52 80L44 102M70 80L64 96M88 80L80 102",
    fine: "",
  },
  2: {
    wash: [["stone", cloudAt(28, 84)]],
    line: cloudAt(26, 82),
    fine: "M36 96R52 93 68 97 86 94",
  },
  3: {
    wash: [
      ["honey", oval(78, 42, 19, 19)],
      ["stone", cloudAt(24, 92), 0.7],
    ],
    line:
      cloudAt(22, 90) + oval(78, 42, 18, 18, 190, 385) + "M78 14L78 8M99 21L104 16M107 42L113 42",
    fine: "",
  },
  4: {
    wash: [
      ["honey", oval(62, 50, 24, 24)],
      ["sky", "M14 94R20 84 34 82 46 86 58 90 48 98 24 99Z", 0.8],
    ],
    line:
      oval(60, 50, 23, 23) +
      "M60 17L60 8M84 27L90 20M93 50L103 50M36 27L30 20M27 50L17 50" +
      "M20 98R12 94 16 86 26 84 34 76 46 80 50 88 62 90 60 98 20 98",
    fine: "",
  },
  5: {
    wash: [["honey", oval(62, 62, 26, 26)]],
    line:
      oval(60, 60, 25, 25) +
      "M60 25L60 12M85 35L94 26M95 60L108 60M85 85L94 94M60 95L60 108M35 85L26 94M25 60L12 60M35 35L26 26",
    fine: "",
  },
};

/** A round stone, flat underneath, sitting on this point. */
const stone = (x: number, y: number, w: number, h: number) => {
  const at = (dx: number, dy: number) => `${(x + dx * w).toFixed(1)} ${(y + dy * h).toFixed(1)}`;
  return `M${at(-1, -0.2)}R${[at(-0.75, -0.8), at(-0.1, -1), at(0.6, -0.85), at(1, -0.25), at(0.8, 0.1), at(0, 0.18), at(-0.8, 0.12), at(-1, -0.2)].join(" ")}`;
};
const BACK = stone(38, 66, 11, 13) + stone(80, 65, 12, 11) + stone(59, 61, 15, 19);
const SIDES = stone(20, 78, 9, 9) + stone(101, 77, 9, 8);
const FRONT =
  stone(31, 92, 11, 8) + stone(52, 98, 12, 8) + stone(74, 98, 11, 7) + stone(92, 90, 10, 9);

/** The stones and the bank. Drawn apart from the water, so the water can come in. */
export const springStones: Drawing = {
  wash: [
    ["leaf", "M6 84R20 66 40 58 60 52 84 56 104 68 115 86 104 100 76 107 44 107 16 100Z", 0.5],
    ["stone", BACK],
    ["stone", SIDES + FRONT],
  ],
  line: BACK + SIDES + FRONT,
  fine:
    "M8 86R7 79 3 74M10 86R11 78 13 72M12 87R15 81 19 78M108 88R107 80 103 75M111 88R112 80 116 74M113 89R116 84 119 82" +
    "M53 48R58 45 64 45M75 58R80 56 85 57M33 57R37 55 41 56" +
    "M42 44R40 36 34 32M43 44R44 34 50 28M41 41R36 41 33 39M45 38R49 37 51 34",
};
export const springWater: Drawing = {
  wash: [
    ["sky", oval(60, 79, 32, 11)],
    ["sky", oval(61, 80, 28, 8), 0.7],
  ],
  line: "",
  fine:
    oval(60, 79, 33, 11.5, 20, 160) +
    oval(60, 79, 33, 11.5, 200, 250) +
    oval(60, 79, 33, 11.5, 290, 340) +
    "M42 76R50 74 58 76M62 82R72 80 80 82M50 85R56 84 62 85",
};
