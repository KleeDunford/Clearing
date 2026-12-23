/** The spring, in the same hand as the margin drawings. How to read a path: components/art/ink.ts. */
import type { Drawing } from "@/components/art";
import { oval } from "@/components/art/ink";

export { weather } from "@/components/art";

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
