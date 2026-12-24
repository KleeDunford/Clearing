import type { Drawing } from "./drawing";
import { bend } from "./pen";
import type { Pen } from "./pen";

const coat =
  "60,120 68,98 86,80 108,70 132,71 154,83 170,104 178,130 178,152 170,166 154,170 128,168 104,166 86,158 72,142";
const face =
  "64,112 56,119 47,130 39,141 30,147! 29,155! 36,160 47,164 60,168 78,171 104,168 100,150 88,134 76,120";

/** Whatever has picked him today. He would like to guess. */
const STUCK = {
  leaf(p: Pen) {
    const leaf = "100,74 103,60 116,49 134,46 152,49! 146,63 131,74 114,79";
    p.paper(leaf);
    p.wash(leaf, "redbreast", 0.85, "146,50 92,90");
    p.wash("102,73 118,66 134,58 150,50 145,63 131,74 114,79", "redbreastDeep", 0.5);
    p.outline(leaf, 1.1);
    p.ink("92,80 104,73 120,64 136,56 150,50 / 114,67 112,57 / 126,61 125,51 / 119,65 130,70", 0.8);
  },
  apple(p: Pen) {
    const apple = "106,60 112,46 126,48 140,45 148,59 143,75 128,81 112,77";
    p.paper(apple);
    p.wash(apple, "ember", 0.9, "134,46 100,96");
    p.wash("128,81 143,75 148,59 141,48 138,62 128,72 112,77", "redbreastDeep", 0.6);
    p.wash("112,54 118,50 119,58 114,62", "gleam", 0.6);
    p.outline(apple, 1.2);
    p.ink("126,51 125,43 129,36", 1.6);
    const leaf = "128,40 136,33 147,34! 140,41 131,43";
    p.paper(leaf);
    p.wash(leaf, "moss", 0.9);
    p.outline(leaf, 0.9);
  },
};

const carrying = (stuck: keyof typeof STUCK | null): Drawing => ({
  talk: bend([96, 140], [-1, 0], 10, 50, [0, -3]),
  shadow: [104, 78],
  sway: { pivot: [72, 132], degrees: -10 },
  draw(p) {
    // Far feet.
    p.paper("84,166 82,176 76,182 90,184 96,176 98,166");
    p.wash("84,166 82,176 76,182 90,184 96,176 98,166", "spineDeep", 0.6);

    p.paper(coat);
    p.wash(coat, "spine", 0.95);
    p.wash(
      "70,140 96,150 130,150 164,140 178,126 178,152 170,166 146,170 110,167 86,158",
      "spineDeep",
      0.8,
      "140,172 126,110",
    );

    // Spines, back row to front row.
    const far = { length: 17, lean: 48, gap: 3.2, width: 1.7, spread: 5 };
    p.fur("62,116 70,97 87,79 108,69 132,70 154,82 170,103 178,129 178,148", far, "spineDeep");
    p.fur(
      "64,120 74,101 90,85 110,76 132,77 151,89 165,108 172,132",
      { ...far, gap: 4 },
      "spineTip",
    );
    p.fur(
      "68,122 80,105 96,93 113,87 131,89 148,100 159,117 165,140",
      { ...far, lean: 40 },
      "spineDeep",
    );
    p.fur(
      "70,124 84,110 99,99 115,94 131,97 146,108 155,124 160,144",
      { ...far, lean: 36, gap: 4.4 },
      "spineTip",
    );
    p.fur(
      "74,128 88,115 104,107 121,105 137,110 150,122 157,140",
      { ...far, lean: 32 },
      "spineDeep",
    );
    p.fur(
      "78,132 92,121 107,115 123,115 137,122 146,136 149,150",
      { ...far, lean: 28, gap: 4.4 },
      "spineTip",
    );
    p.fur("82,136 97,127 112,124 126,127 136,137 140,152", { ...far, lean: 24 }, "spineDeep");
    p.fur("88,142 102,135 115,134 126,140 131,152", { ...far, lean: 20, gap: 4.4 }, "spineTip");
    p.fur("97,152 108,146 117,148 122,157", { ...far, lean: 16, gap: 4.4 }, "spineTip");

    if (stuck) {
      STUCK[stuck](p);
      // It is stuck: some of him comes through in front of it.
      p.fur("96,88 110,83 126,81 142,86", { ...far, lean: 62, gap: 6, length: 15 }, "spineDeep");
      p.fur("100,90 116,86 134,86", { ...far, lean: 58, gap: 8, length: 14 }, "spineTip");
    }

    // Skirt of soft fur along the side.
    p.fur(
      "92,160 112,164 134,166 154,164 170,156",
      { length: 13, lean: -50, gap: 2.6, width: 1.6 },
      "muzzle",
    );

    // Near feet.
    const hind = "140,166 140,176 130,182 152,184 160,176 160,164";
    const fore = "70,166 68,176 58,183 78,184 84,176 86,166";
    for (const foot of [hind, fore]) {
      p.paper(foot);
      p.wash(foot, "muzzle", 0.9);
      p.outline(foot, 1);
    }
    for (const x of [58, 132])
      p.ink(
        `${x},184 ${x + 6},180 / ${x + 6},185 ${x + 11},181 / ${x + 12},185 ${x + 16},181`,
        1.1,
      );

    p.paper(face);
    p.wash(face, "muzzle", 0.7, "84,130 32,160");
    p.wash("47,131 54,126 62,128 66,138 59,145 49,143", "spineDeep", 0.35, "58,132 42,148");
    p.fur("66,112 74,122 84,134 94,150", { length: 14, lean: 165, gap: 2.4, width: 1.3 }, "muzzle");
    p.fur("72,150 84,156 98,162", { length: 10, lean: -30, gap: 3.4, width: 1 }, "inkSoft");
    p.ink("63,112 56,119 47,130 39,141 30,147 / 30,156 36,160 47,164 60,168 78,171", 1.3);
    p.ink("36,156 43,158 51,155", 0.9);

    // Ear.
    p.moving(() => {
      p.paper("64,126 66,115 75,112 82,119 80,129 72,133");
      p.wash("64,126 66,115 75,112 82,119 80,129 72,133", "earPink", 0.55);
      p.wash("69,126 70,119 76,118 78,125 74,130", "spineDeep", 0.45);
      p.ink("65,128 65,116 75,112 82,119 80,129", 1.2);
    });

    p.spot(27.5, 149.5, 5.8, 5.2, "nose");
    p.spot(26, 147.6, 1.7, 1.1, "gleam", 0.7);
    p.spot(53, 136, 4, 4.3);
    p.spot(51.7, 134.5, 1.3, 1.3, "gleam");
    p.fur("42,149 48,152", { length: 14, lean: -30, gap: 2, width: 0.5 }, "inkSoft");
  },
  eyes: [[53, 136, 4.8, "muzzle"]],
});

const [leaf, apple, nothing] = [carrying("leaf"), carrying("apple"), carrying(null)];

export const hedgehog: Drawing = {
  ...leaf,
  /** The apple of the fifth part, and nothing at all in the last one. */
  at: (part) => (part === 4 ? apple : part === 7 ? nothing : leaf),
};
