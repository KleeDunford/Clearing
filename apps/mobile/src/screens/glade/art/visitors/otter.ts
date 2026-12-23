import type { Drawing } from "./drawing";
import { bend } from "./pen";

const body =
  "38,61 44,51 55,43 70,39 84,42 93,51 97,64 98,79 103,95 113,112 125,130 133,148 133,165 124,178 / 106,183 90,182 82,174 / " +
  "79,160 77,144 73,126 69,110 67,96 67,85 61,78 50,75 41,70";
const tail = "118,156 132,152 146,162 162,172 180,178 198,180! 183,186 160,188 138,187 122,182";
const farArm = "70,98 61,100 53,105 47,112 46,118 52,119 58,114 66,111 74,110";
const nearArm =
  "82,90 92,95 97,106 92,118 82,123 72,122 63,127 55,131 50,127 53,119 62,113 71,110 76,101";
const nearFoot = "110,171 98,174 84,176 70,179 60,183 62,186 86,187 110,186 121,182";
const farFoot = "90,171 76,173 63,176 53,180 55,184 76,185 94,182";

export const otter: Drawing = {
  talk: bend([92, 88], [-0.2, -1], 9, 40, [-1, 0]),
  shadow: [118, 66],
  sway: { pivot: [128, 174], degrees: -4, slow: true },
  portrait: [22, 26, 94],
  draw(p) {
    p.moving(() => {
      p.paper(tail);
      p.wash(tail, "otter", 0.95, "124,176 200,160");
      p.wash("126,176 146,176 168,178 197,180! 182,185 160,187 138,186 122,182", "otterDeep", 0.7);
      p.outline(tail, 1.3);
      p.fur("136,164 154,172 176,179", { length: 9, lean: 6, gap: 3.4, spread: 5 }, "otterDeep");
    });

    for (const part of [farFoot, farArm]) {
      p.paper(part);
      p.wash(part, "otterDeep", 0.85);
      p.outline(part, 0.9);
    }

    p.paper(body);
    p.wash(body, "otter", 0.95, "116,100 50,150");
    p.wash(
      "46,50 55,43 70,39 84,42 93,51 97,64 98,79 103,95 113,112 125,130 133,148 133,165 124,177 122,154 110,130 98,112 91,94 88,76 82,60 70,52 56,51",
      "otterDeep",
      0.75,
      "122,130 70,60",
    );
    // Pale from the chin to the belly.
    p.wash(
      "40,68 50,72 62,69 74,71 82,82 84,100 87,122 91,146 94,176 82,174 79,160 77,144 73,126 69,110 67,96 67,85 61,78 50,75",
      "paper",
      0.85,
      "62,90 112,120",
    );
    p.fur(
      "90,64 94,84 106,108 121,132 128,154",
      { length: 10, lean: 6, gap: 3.4, spread: 6 },
      "otterDeep",
    );
    p.fur("72,82 75,98", { length: 7, lean: 14, gap: 4, width: 0.8, spread: 4 }, "inkSoft");
    p.fur(
      "81,130 85,146 88,164",
      { length: 7, lean: 10, gap: 4, width: 0.8, spread: 4 },
      "inkSoft",
    );
    p.outline(body, 1.4);

    // Haunch and long webbed foot.
    p.wash(
      "94,179 90,164 96,150 109,143 122,147 131,159 129,174 118,183 102,183",
      "otter",
      0.7,
      "124,146 92,184",
    );
    p.ink("94,173 90,163 96,150 109,143 121,147", 1.2);
    p.fur("100,158 111,152 122,160", { length: 9, lean: 12, gap: 3.6, spread: 7 }, "otterDeep");
    p.paper(nearFoot);
    p.wash(nearFoot, "otterDeep", 0.75, "56,184 124,170");
    p.outline(nearFoot, 1.1);
    p.ink("62,184 72,181 / 69,186 79,182 / 77,186.5 87,183", 0.8);

    p.paper(nearArm);
    p.wash(nearArm, "otter", 0.95, "94,98 46,140");
    p.wash("72,122 63,127 55,131 50,127 53,119 62,114 68,116", "otterDeep", 0.7);
    p.ink("92,95 97,106 92,118 82,123 72,122 63,127 55,131 50,127 53,119 62,113 71,110", 1.2);
    p.ink("53,129 56,124 / 58,129 61,124", 0.7);
    p.fur(
      "84,99 88,107 84,115",
      { length: 7, lean: 10, gap: 4, width: 0.9, spread: 4 },
      "otterDeep",
    );

    // Broad flat head: small low ear, blunt whiskered muzzle.
    p.wash("80,56 83,51 88,52 90,58 87,63 82,62", "otterDeep", 0.8);
    p.ink("79,59 81,51 87,50 91,56 89,63", 1.1);
    p.wash("38,66 43,61 52,61 58,67 55,74 47,75", "paper", 0.7);
    p.spot(57, 55.5, 3.2, 3.3);
    p.spot(56, 54.3, 1, 1, "gleam");
    p.wash("33.5,61 37,57 42.5,58 43.5,63 39,66 34.5,64.5", "nose", 0.95);
    p.ink("39,66 41,70 48,72 57,69", 1);
    p.fur("45,66 52,69", { length: 24, lean: 196, gap: 1.7, width: 0.5 }, "inkSoft");
    p.fur("48,70 54,71", { length: 20, lean: -58, gap: 1.8, width: 0.5 }, "inkSoft");
  },
  eyes: [[57, 55.5, 3.7, "otter"]],
};
