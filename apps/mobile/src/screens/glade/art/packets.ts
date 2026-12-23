/**
 * The seed packets, one for each kind of flower, with that flower on it. In the hand of the margin
 * drawings. How to read a path: components/art/ink.ts.
 */
import type { FlowerName } from "@clearing/core";
import type { Drawing } from "@/components/art";
import { oval } from "@/components/art/ink";

const paper = "M28 13L91 9L98 107L34 111ZM29 23L92 19";
const crimp =
  "M35 13L35 22M44 12L44 21M53 12L53 21M62 11L62 20M71 11L71 20M80 10L80 19M42 99L88 96M54 105L77 103";

/** One bell of a bluebell, hanging from this point, its rim turned out. */
const bell = (x: number, y: number, s = 1) =>
  `M${x} ${y}R${x - 5 * s} ${y + 3 * s} ${x - 5.5 * s} ${y + 10 * s} ${x - 8 * s} ${y + 14 * s}` +
  `L${x - 3 * s} ${y + 12 * s}L${x} ${y + 15 * s}L${x + 3 * s} ${y + 12 * s}L${x + 8 * s} ${y + 13 * s}` +
  `R${x + 5.5 * s} ${y + 9 * s} ${x + 5 * s} ${y + 3 * s} ${x} ${y}`;
const bells = [bell(47, 46), bell(55, 57, 0.95), bell(72, 41), bell(76, 56, 0.9)].join("");

/** Five round petals, or as many as asked for, about this point. */
const petals = (x: number, y: number, r: number, count: number, turn = -90) =>
  Array.from({ length: count }, (_, i) => {
    const at = (degrees: number, far: number) => {
      const a = ((turn + (i * 360) / count + degrees) * Math.PI) / 180;
      return `${(x + Math.cos(a) * far).toFixed(1)} ${(y + Math.sin(a) * far).toFixed(1)}`;
    };
    const half = 180 / count;
    return `M${at(-half, r * 0.3)}R${at(-half * 0.85, r * 0.85)} ${at(-half * 0.35, r * 1.04)} ${at(0, r * 0.92)} ${at(half * 0.35, r * 1.04)} ${at(half * 0.85, r * 0.85)} ${at(half, r * 0.3)}`;
  }).join("");

/** Small round buds up both sides of a leaning stem. */
const buds = (x: number, y: number, lean: number) =>
  Array.from({ length: 8 }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    const up = i * 4.6;
    return oval(x + (lean * up) / 40 + side * (4.6 - i * 0.35), y - up, 3.3 - i * 0.14, 2.7);
  }).join("");

export const packets: Record<FlowerName, Drawing> = {
  bluebells: {
    wash: [
      ["sky", bells, 1.25],
      ["leaf", "M60 92R48 80 44 68 54 76 62 92ZM64 92R74 80 80 72 76 84Z"],
    ],
    line: paper + bells + "M62 93R63 70 64 50 61 36 53 34 47 45M63 60R58 54 56 56M63 46R66 36 70 36 72 40M64 62R70 50 74 52 76 55", // prettier-ignore
    fine: crimp + "M61 92R48 82 43 66 54 74 61 86M64 90R74 80 81 70 77 84 65 93",
  },
  primroses: {
    wash: [
      ["honey", petals(50, 46, 13, 5) + petals(74, 56, 11, 5, -70), 1.2],
      ["leaf", "M60 92R42 92 38 80 48 76 60 88ZM64 92R76 94 86 84 78 77 66 86Z"],
    ],
    line:
      paper +
      petals(50, 46, 13, 5) +
      petals(74, 56, 11, 5, -70) +
      "M61 92R58 76 52 60M63 92R66 80 72 69M60 92R42 92 37 80 48 75 60 90M64 92R78 95 87 83 78 76 64 90",
    fine:
      crimp +
      oval(50, 46, 3, 3) +
      oval(74, 56, 2.6, 2.6) +
      "M56 88R50 82 44 81M68 89R74 84 80 82M50 82L49 78M74 84L76 80",
  },
  poppies: {
    wash: [
      ["clay", "M42 46R38 32 52 25 66 26 80 32 80 48 74 60 60 60 48 60ZM72 74R68 66 76 62 85 66 85 74Z", 1.4], // prettier-ignore
      ["leaf", "M60 94R46 92 40 82 50 84 60 90ZM64 92R74 90 80 84 78 91Z"],
    ],
    line:
      paper +
      "M43 40R41 29 50 25 60 28 70 24 80 29 79 40" +
      "M60 48R54 37 42 37 37 45 40 56 50 61 58 57 60 48" +
      "M61 48R66 37 78 36 85 43 82 54 73 60 64 57 61 48" +
      "M61 60R64 76 62 95M64 84R68 80 73 78 77 75" +
      "M70 73R69 65 77 63 85 66 86 73 78 76 70 73",
    fine:
      crimp +
      oval(60.5, 47, 5, 4) +
      "M57 41L55 36M61 40L61 34M65 41L67 36M54 49L49 50M67 48L72 48M57 53L54 56M65 53L67 56" +
      "M60 94R46 92 39 81 47 84 46 80 54 86 61 90M64 93R74 91 82 83 74 84",
  },
  heather: {
    wash: [
      ["plum", buds(46, 72, -7) + buds(61, 62, 2) + buds(75, 71, 7), 1.3],
      ["leaf", "M56 94R52 84 50 78 60 82 70 78 68 92Z"],
    ],
    line: paper + "M59 94R52 82 46 74 40 40M61 94R61 74 62 60 63 28M63 94R69 82 75 71 81 38",
    fine:
      crimp +
      buds(46, 72, -7) +
      buds(61, 62, 2) +
      buds(75, 71, 7) +
      "M54 86L47 85M56 90L49 91M67 87L74 86M65 91L72 92M61 72L56 69M61 70L66 67",
  },
};
