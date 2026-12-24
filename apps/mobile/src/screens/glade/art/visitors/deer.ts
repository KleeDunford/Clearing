import type { Drawing } from "./drawing";
import { bend } from "./pen";

const body =
  "53,40 63,51 73,64 85,77 99,86 / 113,90 130,89 146,87 157,92 163,101 165,114 162,128 / 150,130 140,119 124,129 104,134 " +
  "84,131 / 71,122 63,111 59,99 58,86 56,73 52,62 44,49";
const head = "26,64 34,56 42,48 50,40 58,42 60,51 57,59 51,65 / 41,70 34,72 28,72 25,69";
const nearFore =
  "70,106 71,124 73,140 73.5,150 74.5,160 74.5,171 72,177 69,184! 78,184! 79.5,177 79.5,170 79,160 81,150 83,140 88,128 96,112";
const nearHind =
  "140,98 137,114 140,126 148,136 153,145 154,153 153,163 152,172 149,178 146,184! 155,184! 157.5,177 157.5,170 158.5,160 161,151 164,143! 164,133 167,119 163,100";
const farFore =
  "62,110 55,122 47,132 46,138 51,143 58,149 63,154 65,159 65,167! 72,165! 71,157 68,150 61,143 56,137 65,130 77,122";
const farHind =
  "128,118 134,130 141,140 143,148 142,158 140,171 137,177 134,184! 143,184! 145.5,177 145.5,170 147,159 149,150 152,142! 154,130";
const nearEar = "52,43 55,34 63,27 76,24! 72,34 65,41 57,46";
const farEar = "44,43 41,33 43,24 49,17! 53,26 52,35 49,42";

const dapples = [
  [104, 96],
  [116, 99],
  [128, 98],
  [140, 96],
  [150, 98],
  [97, 102],
  [109, 106],
  [122, 107],
  [134, 106],
  [116, 114],
  [129, 114],
] as const;
const rumpDapples = [
  [146, 106],
  [155, 106],
  [150, 115],
  [142, 115],
  [157, 118],
] as const;

/** His story is about these, so he wears what he has been telling. Far side first, then near. */
const ANTLERS = {
  two: [
    "44,45! 41,37 34,31 28,23! 36,27 39.5,29 38,24 37,17 33,7! 40,16 42,26 45,35 48,43!",
    "48,44! 47.5,35 43.5,25 42.5,14! 47,21 50,27 51,22 56,14 60,4! 60,14 55,25 52.5,34 53,43!",
  ],
  three: [
    "44,45! 41,37 33,31 26,23! 34,25 38,27 35.5,22 28,16 23,8! 30,11 34.5,15 33,10 29,5! 38,14 41,25 45,35 48,43!",
    "48,44! 47,34 43,24 41,13! 46.5,20 49.5,26 50.5,20 49.5,10 51,2! 54,9 55,15 58,10 63,1! 62,12 55.5,24 52.5,34 53,43!",
  ],
  soft: ["42,45 41,39 44,36 47,39 47,44", "47.5,43 47.5,36 51,33.5 54,37 53.5,43"],
} as const;
type Antlers = keyof typeof ANTLERS;
const horn = (kind: Antlers) => (kind === "soft" ? "deerDeep" : "disc");

const withAntlers = (far: Antlers | null, near: Antlers | null): Drawing => ({
  talk: bend([84, 84], [-0.8, -1], -9, 48, [0, 2]),
  shadow: [112, 60],
  sway: { pivot: [54, 44], degrees: 12 },
  draw(p) {
    if (far) {
      p.wash(ANTLERS[far][0], horn(far), 0.95);
      p.outline(ANTLERS[far][0], 0.9);
    }
    for (const leg of [farHind, farFore]) {
      p.paper(leg);
      p.wash(leg, "deerDeep", 0.8);
      p.outline(leg, 0.9);
    }
    p.wash("136,179 145,179 143,184! 134,184!", "stocking", 0.95);
    p.wash("64.5,161 71.5,159 72,165! 65,167!", "stocking", 0.95);

    p.paper(farEar);
    p.wash(farEar, "deerDeep", 0.8);
    p.outline(farEar, 1);

    const tail = "156,90 165,94 171,106 171,120! 165,116 160,104";
    p.paper(tail);
    p.wash("158,90 165,94 171,106 171,119! 168,106 163,97", "stocking", 0.8);
    p.outline(tail, 1);

    p.paper(body);
    p.wash(
      "53,40 63,52 74,65 86,78 100,86 114,90 131,89 146,88 157,92 163,102 164,114 160,124 142,116 122,119 98,119 80,116 69,108 63,94 60,78",
      "deer",
      0.95,
      "110,84 92,170",
    );
    p.wash(
      "57,45 68,58 82,74 98,85 114,90 131,89 146,88 158,94 148,98 130,96 108,96 88,88 72,72",
      "deerDeep",
      0.65,
      "110,84 108,104",
    );
    p.wash("60,88 68,98 82,110 92,125 78,123 66,112 60,100", "deerDeep", 0.4, "62,110 86,98");
    p.wash("88,129 106,127 124,123 138,118 124,129 104,134", "slate", 0.4);
    p.wash("54,66 61,69 64,79 61,87 57,80", "paper", 0.6);
    for (const [x, y] of dapples) p.spot(x, y, 2.2 + (x % 3) * 0.2, 1.8, "paper");

    p.paper(nearHind);
    p.wash(nearHind, "deer", 0.95, "150,96 148,200");
    p.wash("158,98 166,116 164,134 163,144 158,154 158,140 159,120", "deerDeep", 0.5);
    p.wash("148,179 157,179 155,184! 146,184!", "stocking", 0.95);
    for (const [x, y] of rumpDapples) p.spot(x, y, 2.1, 1.7, "paper");
    p.ink(
      "137,112 140,126 148,136 153,145 154,153 153,163 152,172 149,178 146,184 155,184 157.5,177 157.5,170 158.5,160 161,151 164,143",
      1.1,
    );
    p.ink("164,143 164,133 167,119 163,101 / 151,184 152,179", 1);

    p.paper(nearFore);
    p.wash(nearFore, "deer", 0.95, "80,100 74,200");
    p.wash("71,179 79.5,179 78,184! 69,184!", "stocking", 0.95);
    p.ink(
      "70,116 73,140 73.5,150 74.5,160 74.5,171 72,177 69,184 78,184 79.5,177 79.5,170 79,160 81,150 83,140 88,128 / 74,184 75,179",
      1.1,
    );

    p.outline(body, 1.3);
    p.fur("66,60 78,74 92,86", { length: 7, lean: 10, gap: 4, width: 0.8, spread: 4 }, "deerDeep");
    p.fur(
      "64,100 72,110 82,119",
      { length: 7, lean: -10, gap: 4, width: 0.8, spread: 5 },
      "deerDeep",
    );
    p.fur(
      "98,110 116,112 134,110",
      { length: 7, lean: 4, gap: 5, width: 0.7, spread: 5 },
      "deerDeep",
    );

    p.paper(head);
    p.wash(
      "29,62 35,55 43,47 51,40 58,43 60,52 56,60 49,64 41,63 35,66 29,67",
      "deer",
      0.95,
      "53,41 33,75",
    );
    p.wash("37,53 44,46 51,41 53,47 46,51 39,56 33,61", "deerDeep", 0.5);
    if (near) p.wash(ANTLERS[near][1], horn(near), 0.95);
    p.outline(head, 1.2);
    if (near) p.outline(ANTLERS[near][1], 1.1);
    p.ink("29,69 35,68 41,66", 0.8);
    p.wash("24,66 27,62 31,64 30,69 25,70", "nose", 0.95);

    p.moving(() => {
      p.paper(nearEar);
      p.wash(nearEar, "deer", 0.95, "55,47 77,13");
      p.wash("57,42 60,35 67,29 73,27 70,34 64,40", "earPink", 0.55);
      p.outline(nearEar, 1.2);
      p.fur("57,43 60,36 67,30", { length: 6, lean: -30, gap: 2.6, width: 0.8 }, "paper");
    });

    p.wash("37,58 40,52 46,51 49,56 44,60", "paper", 0.55);
    p.spot(43, 55.4, 3, 2.9);
    p.spot(42, 54.4, 0.9, 0.9, "gleam");
    p.ink("38,57 41,52 46,52.5", 1);
  },
  eyes: [[43, 55.4, 3.6, "deer"]],
});

const [none, two, one, soft, three] = [
  withAntlers(null, null),
  withAntlers("two", "two"),
  withAntlers(null, "two"),
  withAntlers("soft", "soft"),
  withAntlers("three", "three"),
];

export const deer: Drawing = {
  ...two,
  /** Not there yet, two points, one gone, both gone, two soft bumps, and bigger the next time. */
  at: (part) => [none, two, two, two, one, none, none, soft][part] ?? three,
};
