import type { Drawing } from "./drawing";
import { bend } from "./pen";

const coat =
  "84,54 96,52 110,54 119,62 123,78 124,98 127,120 131,138! 116,142 98,143 80,141 70,136! 73,116 76,96 75,78 77,62";
const pack = "94,62 108,59 120,63 126,75 127,92 123,102 107,105 94,102 90,91 90,74";
const roll = "87,106 92,101 108,103 126,99 131,104 128,111 110,114 92,113";
const sleeve = "80,59 71,71 62,82 53,87 56,96 68,95 79,86 86,74";
const brim = "71,38 81,33 96,31 112,33 122,38 114,43 96,45 80,43";
const crown = "82,36 83,25 90,18 101,17 109,24 111,35 97,38";

const turn = bend([96, 58], [0, -1], -9, 14, [-3, 0]);

export const traveler: Drawing = {
  // Only the head turns, not the staff beside it.
  talk: (x, y) => (x > 66 ? turn(x, y) : [x, y]),
  shadow: [98, 44],
  sway: { pivot: [84, 60], degrees: 8, slow: true },
  portrait: [46, 6, 96],
  draw(p) {
    // Mid-step: one boot flat, the other heel lifting.
    for (const [leg, boot, strength] of [
      [
        "81,138 97,139 95,156 93,170 92,183 74,184 75,179 83,173 82,156",
        "82,166 94,167 92,183 74,184 75,179 83,173",
        0.95,
      ],
      [
        "102,140 118,139 120,154 124,166 129,175 126,182 113,184 110,180 112,173 106,158",
        "110,167 124,165 129,175 126,182 113,184 110,180 113,173",
        0.75,
      ],
    ] as const) {
      p.paper(leg);
      p.wash(leg, "trousers", strength);
      p.wash(boot, "stocking", 0.9);
      p.outline(leg, 1.1);
    }

    p.ink("45,16 48,60 53,110 59,184", 3, "packDeep");

    p.paper(coat);
    p.wash(coat, "coat", 0.95, "78,70 136,160");
    p.wash("116,104 126,112 131,138! 116,142 104,143 108,126", "coatDeep", 0.7, "134,146 104,112");
    p.wash(
      "77,62 84,60 85,84 84,108 86,141 70,136! 73,116 76,96 75,78",
      "coatDeep",
      0.5,
      "70,140 84,64",
    );
    p.outline(coat, 1.2);
    p.ink("99,118 98,130 97,142 / 86,112 83,126 80,140 / 118,116 121,128 122,140", 0.9);
    p.ink("76,98 90,101", 0.9);

    // Far sleeve, hand on the strap.
    p.wash("120,64 127,76 129,92 126,99 122,84", "coatDeep", 0.8);

    p.paper(sleeve);
    p.wash(sleeve, "coat", 0.95);
    p.wash("86,75 79,86 68,95 56,96 55,92 68,86 78,78", "coatDeep", 0.65);
    p.ink("80,60 71,71 62,82 53,87 56,96 68,95 79,86 85,76", 1.2);
    const hand = "48,84 54,83 58,88 57,95 51,97 47,92";
    p.paper(hand);
    p.wash(hand, "skin", 0.85);
    p.outline(hand, 1);
    p.ink("48,88 53,88 / 48,92 53,92", 0.7);

    // Bedroll under a small pack.
    p.paper(roll);
    p.wash(roll, "blanket", 0.85, "88,102 136,116");
    p.outline(roll, 1.1);
    p.ink("98,102 97,108 98,114 / 118,101 119,107 118,113", 1.4, "packDeep");
    p.paper(pack);
    p.wash(pack, "pack", 0.95, "92,66 134,120");
    p.wash(
      "113,62 122,65 127,76 127,92 123,102 107,105 116,94 118,78",
      "packDeep",
      0.65,
      "126,96 106,80",
    );
    p.outline(pack, 1.3);
    p.ink("90,77 107,81 126,76 / 101,80 101,88 / 116,79 117,87", 1);
    p.ink("91,80 85,70 83,58", 1.8, "packDeep");

    // Hair, a sliver of cheek, and a scarf.
    p.paper("82,40 80,46 83,53 94,56 108,52 110,40");
    p.wash("82,40 80,46 83,53 92,55 94,40", "skin", 0.8);
    p.wash("88,38 87,46 92,53 104,54 111,47 111,38", "stocking", 0.8);
    p.ink("82,42 80,46 82,51 86,54", 1);
    const scarf = "80,52 92,56 108,51 114,56 106,62 91,63 79,59";
    // One end hangs loose and stirs.
    p.moving(() => {
      const end = "83,59 80,68 73,77 79,82 87,73 91,62";
      p.paper(end);
      p.wash(end, "bill", 0.8);
      p.ink("83,60 80,68 73,77 79,82 87,73 90,63", 1);
      p.fur("73,77 80,82", { length: 4.5, lean: -80, gap: 1.8 });
    });
    p.paper(scarf);
    p.wash(scarf, "bill", 0.85);
    p.ink("80,52 92,56 108,51 114,56 / 106,62 91,63 79,59 / 88,57 94,59", 1);

    p.paper(brim);
    p.wash(brim, "straw", 0.95, "78,32 118,50");
    p.wash("76,40 96,39 118,39 114,43 96,45 80,43", "packDeep", 0.45);
    p.outline(brim, 1.2);
    p.paper(crown);
    p.wash(crown, "straw", 0.95, "84,20 114,44");
    p.wash("81.5,36! 82.5,29! 96,32 110,28! 111.5,35! 97,39", "coatDeep", 0.85);
    p.outline(crown, 1.2);
    p.fur("78,37 96,41 116,38", { length: 7, lean: 8, gap: 6, width: 0.7 }, "packDeep");
  },
  // The face is turned away.
  eyes: [],
};
