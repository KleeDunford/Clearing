import type { Drawing } from "@/components/art";
import { hairs, oval } from "@/components/art/ink";

/** Left, then right. His story is about these, so he wears what he has been telling. */
const ANTLERS = {
  two: [
    "M48 31R45 25 45 18 48 10M45.5 22R42 19 40 16 39 12",
    "M61 29R61 22 63 15 67 7M62 18R59 15 58 12 58 8",
  ],
  three: [
    "M48 31R44 24 44 16 48 6M45 23R41 20 38 17 36 12M44.5 14R42 11 40 8 40 4",
    "M61 29R61 21 64 13 70 4M62 19R58 16 57 12 57 7M65 11R64 8 64 5 65 1",
  ],
  soft: ["M45 32R45 27 49 25 52 30", "M59 30R60 25 65 25 66 30"],
};
type Antlers = keyof typeof ANTLERS;

/** Young, shy, and ready to leave at any moment. If you move, he was never here. */
const withAntlers = (left: Antlers | null, right: Antlers | null): Drawing => ({
  wash: [
    [
      "leaf",
      "M4 88R2 58 10 40 30 44 34 56 30 74 34 92 30 112 10 112ZM80 40R98 34 114 46 117 74 112 98 96 98 82 86 74 72 78 56Z",
      0.5,
    ],
    [
      "bark",
      "M36 40R44 30 58 28 70 32 76 46 72 62 62 74 66 88 82 112 40 112 42 90 42 74 34 58Z",
      0.8,
    ],
    [
      "clay",
      "M36 40R24 38 14 30 8 22 22 20 36 26 44 34ZM68 32R74 18 88 8 100 6 98 20 88 32 74 40Z",
      0.9,
    ],
    ["bark", "M60 34R72 40 74 56 64 72 68 90 80 112 58 112 58 88 56 66 62 50Z", 0.8],
    ["chalk", "M42 76R48 70 56 72 62 78 58 88 48 90 42 84Z"],
    [
      "leaf",
      "M12 107R8 96 12 86 18 82 25 92 22 104ZM35 106R31 96 34 88 40 86 45 96 42 106ZM85 104R82 94 88 86 96 82 98 94 94 102ZM61 107R70 107 78 112 80 118 68 118Z",
    ],
    ["leaf", "M17 84R25 92 22 104 13 107ZM38 85R45 95 42 104 36 106ZM94 82R99 92 94 101 86 104Z"],
  ],
  line:
    "M40 36R28 40 14 34 5 21R18 17 34 22 44 32" +
    "M68 31R70 18 84 8 101 4R102 18 92 32 76 39" +
    "M40 36R33 46 33 56 37 66 41 78M76 39R78 50 74 62 68 70 63 80" +
    "M41 78R42 87 48 92 54 92 61 88 63 80" +
    "M44 33R50 30 58 28 67 30" +
    (left ? ANTLERS[left][0]! : "") +
    (right ? ANTLERS[right][1]! : "") +
    "M43 90R44 100 40 108 36 114M65 84R70 96 80 106 88 114",
  fine:
    "M14 25R24 27 32 31 38 35M94 11R84 18 78 26 74 34" +
    "M52 85L52 89M52 89R48 91 45 89M52 89R56 91 59 88" +
    "M2 110R22 104 44 104 66 106 92 102 118 94" +
    "M14 107R8 98 9 88 16 80R24 88 24 99 14 107M36 105R30 97 30 89 36 82R43 89 44 98 36 105M84 103R80 94 84 85 94 80R98 90 95 99 84 103M60 106R68 106 76 111 80 118R70 119 62 115 60 106" +
    "M14 107L16 86M36 105L36 88M84 103L92 85M60 106L75 115",
  close:
    hairs("M46 38R52 34 60 34 68 38", 6, 110, 4) +
    hairs("M40 60R42 66 44 72", 5, -30, 4) +
    hairs("M70 58R66 66 62 72", 5, 30, 4) +
    hairs("M50 94R52 98 56 100", 6, -60, 3) +
    hairs("M68 88R74 98 80 104", 6, -20, 5) +
    hairs("M18 23R26 26 34 30", 4, -40, 3) +
    hairs("M96 12R86 20 80 28", 4, 30, 3),
  dark:
    oval(42, 54, 4, 4.8) +
    oval(68, 52, 3.8, 4.8) +
    "M46 77R52 75 58 77R58 82 55 85 52 86R48 85 46 82 46 77Z",
  light: oval(40.6, 52, 1.4, 1.4) + oval(66.6, 50, 1.4, 1.4) + oval(49.4, 78.6, 1.4, 0.8),
});

const [none, one, soft, three] = [
  withAntlers(null, null),
  withAntlers(null, "two"),
  withAntlers("soft", "soft"),
  withAntlers("three", "three"),
];
export const deer = withAntlers("two", "two");
/** The same steps as the deer in the woods: see ../deer.ts. */
export const deerAt = (part: number): Drawing =>
  [none, deer, deer, deer, one, none, none, soft][part] ?? three;
