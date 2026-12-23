import type { Colour } from "../visitors/palette";
import type { Pen } from "../visitors/pen";

/** One thing, drawn in a 120 by 120 box with its base on y=110. */
export interface Drawing {
  draw(pen: Pen, lit: boolean): void;
  /** Middle and half-width of the ground shadow. */
  shadow: readonly [number, number];
}

/** A bent rod: a line of colour with ink showing on both sides of it. */
function rod(p: Pen, line: string, width: number, colour: Colour) {
  p.ink(line, width + 2);
  p.ink(line, width, colour);
}

/** Wicker: withies sagging from stake to stake, each row hanging between the stakes of the last. */
const at = (across: number, y: number) =>
  `${60.5 + across * (43 - (y - 60) * 0.3)},${y + 8 * (1 - across * across)}`;
const wicker = [66, 72, 78, 84, 90, 96, 102]
  .flatMap((y, row) =>
    [-0.75, -0.25, 0.25, 0.75]
      .map((x) => x + (row % 2) * 0.25)
      .filter((x) => x < 1)
      .map((x) => `${at(x - 0.25, y - 2)} ${at(x, y + 1.5)} ${at(x + 0.25, y - 2)}`),
  )
  .join(" / ");
const stakes = [-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75]
  .map((x) => `${at(x, 62)} ${at(x, 82)} ${at(x, 101)}`)
  .join(" / ");

const basket: Drawing = {
  shadow: [60, 44],
  draw(p) {
    // Far side of the handle, then the hollow.
    rod(p, "26,61 29,38 41,21 60,14 80,20 92,37 95,60", 3.4, "pack");
    p.paper("18,60 36,54 62,52 88,54 104,60 88,67 60,69 34,67");
    p.wash("18,60 36,54 62,52 88,54 104,60 88,67 60,69 34,67", "packDeep", 0.95);

    const bowl = "17,60 34,67 60,70 88,67 105,60 102,80 95,98 88,108 60,111 34,108 27,98 20,80";
    p.paper(bowl);
    p.wash(bowl, "straw", 0.95, "40,60 110,130");
    p.wash("78,70 104,62 101,80 94,97 87,104 70,107 79,92", "pack", 0.75, "104,100 66,80");
    p.ink(stakes, 1, "packDeep");
    p.ink(wicker, 1.5, "packDeep");
    p.outline(bowl, 1.3);
    const rim = "15,59 34,65 60,68 88,65 106,58 107,63 88,71 60,74 34,71 15,64";
    p.paper(rim);
    p.wash(rim, "pack", 0.9);
    p.fur("17,63 34,69 60,72 88,69 104,62", { length: 7, lean: 40, gap: 4.4, width: 1.2 });
    p.outline(rim, 1.1);
  },
};

const lantern: Drawing = {
  shadow: [60, 34],
  draw(p, lit) {
    if (lit) p.haze(60, 70, 58, 48, "flame", 0.55);
    rod(p, "46,31 43,19 49,9 60,5.5 71,9 77,19 74,31", 2.4, "iron");
    const glass = "39,50! 80,50! 84,94! 36,94!";
    p.paper(glass);
    p.wash(glass, lit ? "flame" : "slate", lit ? 0.75 : 0.35);
    if (lit) p.haze(60, 70, 20, 24, "glow", 0.95);
    // Candle.
    p.paper("54,80! 66,80! 67,95! 53,95!");
    p.wash("54,80! 66,80! 67,95! 53,95!", lit ? "glow" : "buff", lit ? 0.8 : 0.6);
    p.outline("54,80! 66,80! 67,95! 53,95!", 0.9);
    p.ink("60,80 60.5,75", 1);
    if (lit) {
      p.wash("60,56! 65,66 66,73 61,78 55,74 55,67", "ember", 0.95);
      p.wash("60,63! 63,69 63,74 60,77 57.5,74 57.5,69", "flame", 0.95);
    }
    // Frame.
    for (const bar of ["35,48! 41,48! 38,96! 32,96!", "79,48! 85,48! 88,96! 82,96!"]) {
      p.paper(bar);
      p.wash(bar, "iron", 0.9);
      p.outline(bar, 1);
    }
    p.ink("60,51 60,55 / 44,54 42,74 / 47,53 46,62", 0.8, "gleam");
    const roof = "30,50! 40,36 50,30! 70,30! 80,36 90,50!";
    p.paper(roof);
    p.wash(roof, "iron", 0.95, "50,54 84,24");
    p.outline(roof, 1.3);
    p.ink("52,31 46,49 / 68,31 74,49", 0.8);
    const foot = "29,95! 91,95! 94,108! 90,111 30,111 26,108!";
    p.paper(foot);
    p.wash(foot, "iron", 0.95, "50,112 90,84");
    p.outline(foot, 1.3);
    p.ink("30,101 60,102 90,101", 0.8);
  },
};

const stool: Drawing = {
  shadow: [60, 36],
  draw(p) {
    for (const [leg, strength] of [
      ["57,56! 64,56! 65,99! 58,99!", 0.95],
      ["36,54! 46,56! 33,110! 25,109!", 0.75],
      ["75,56! 85,54! 95,109! 87,110!", 0.75],
    ] as const) {
      p.paper(leg);
      p.wash(leg, strength > 0.9 ? "packDeep" : "pack", strength);
      p.outline(leg, 1.2);
    }
    p.ink("37,86 60,89 84,86", 2.4, "packDeep");
    const edge = "19,42 32,48 60,53 88,48 101,42 100,51 94,56 80,61 60,63 40,61 26,56 20,51";
    p.paper(edge);
    p.wash(edge, "packDeep", 0.8);
    p.outline(edge, 1.3);
    const seat =
      "19,42 23,37.5 33,34 46,31.7 60,31 74,31.7 87,34 97,37.5 101,42 97,46.5 87,50 74,52.3 60,53 46,52.3 33,50 23,46.5";
    p.paper(seat);
    p.wash(seat, "pack", 0.85, "26,52 102,28");
    p.outline(seat, 1.3);
    p.ink(
      "30,43 34,38.5 46,35.5 62,35 78,36.5 88,40 / 90,44 84,47.5 70,49.5 54,49 42,47 / " +
        "46,42 52,39.5 62,39 72,40.5 74,43 68,45.5 58,46 50,44.5 / 58,42.5 62,41.8 66,42.8",
      0.8,
      "packDeep",
    );
    p.ink("34,55 48,58 / 70,59 86,56", 0.7);
  },
};

const stoneDish: Drawing = {
  shadow: [60, 50],
  draw(p) {
    const stone = "8,74 24,66 60,62 97,66 112,75 108,90 96,102 78,110 44,111 24,104 12,91";
    p.paper(stone);
    p.wash(stone, "stone", 0.85, "80,110 30,50");
    p.wash("64,94 90,88 112,77 108,90 96,102 78,110 44,111 30,106", "shade", 0.6, "90,110 60,86");
    p.outline(stone, 1.4);
    const water = "19,75 34,69 60,67 87,69 102,76 86,83 60,86 34,83";
    p.paper(water);
    p.wash("14,75 32,68 60,65 90,68 106,76 88,84 60,87 32,84", "shade", 0.6);
    p.wash(water, "water", 0.9, "90,86 30,64");
    p.outline(water, 1.1);
    p.wash("30,74 46,71 62,71 52,75 38,77", "gleam", 0.7);
    p.ink("56,78 70,76 82,78 72,81 60,80 / 66,78.5 72,78", 0.8, "gleam");
    // A fallen leaf and some moss.
    p.wash("80,75 88,71 95,73 90,77 83,78", "redbreast", 0.9);
    p.ink("79,77 87,75 95,73", 0.7);
    p.wash("14,92 24,90 32,97 40,104 36,110 24,105", "moss", 0.8);
    p.fur("16,92 26,96 38,105", { length: 4, lean: 80, gap: 2.4, width: 1 }, "coatDeep");
    p.spot(70, 98, 0.9);
    p.fur("50,94 66,92 88,94", { length: 5, lean: 10, gap: 9, width: 0.9, spread: 5 }, "inkSoft");
  },
};

const windChime: Drawing = {
  shadow: [60, 34],
  draw(p) {
    // A forked branch, planted between two stones.
    const branch =
      "25,108! 27,84 24,58 27,34 32,18 34,7! 38,8! 37,20 34,34 46,24 62,18 82,16 98,20! 97,24! 82,22 64,24 48,31 35,45 33,60 35,84 36,108!";
    p.paper(branch);
    p.wash(branch, "packDeep", 0.8, "36,60 20,60");
    p.outline(branch, 1.3);
    p.ink("30,100 30,76 / 28,62 30,44 / 48,27 64,21", 0.8);
    p.wash("32,9 26,4 18,7 22,13 29,13", "moss", 0.9);
    p.wash("96,20 101,12 109,12 107,19 100,23", "moss", 0.9);
    p.ink("35,9 27,9 20,8 / 98,21 103,16 108,13", 0.8);

    p.ink("73,22 72,34 / 73,34 58,42 / 73,34 88,42", 0.9, "inkSoft");
    const ring = "54,42 62,39 73,38 85,39 92,42 85,46 73,47 61,46";
    p.paper(ring);
    p.wash(ring, "pack", 0.95);
    p.outline(ring, 1.1);
    for (const [x, end] of [
      [57, 78],
      [66, 88],
      [80, 84],
      [89, 74],
    ] as const) {
      const tube = `${x - 2.6},51! ${x + 2.6},51! ${x + 2.8},${end}! ${x - 2.8},${end}!`;
      p.ink(`${x},44 ${x},51`, 0.9, "inkSoft");
      p.paper(tube);
      p.wash(tube, "bill", 0.8);
      p.outline(tube, 1);
      p.ink(`${x - 2.6},60 ${x + 2.6},60`, 0.7);
    }
    p.ink("73,47 73,92", 0.9, "inkSoft");
    p.wash("73,90 79,96 73,103 67,96", "water", 0.9);
    p.outline("73,90 79,96 73,103 67,96", 1);

    for (const stone of [
      "10,110 11,101 19,97 27,101 29,110",
      "31,111 33,103 42,99 51,103 53,110",
    ]) {
      p.paper(stone);
      p.wash(stone, "stone", 0.9);
      p.outline(stone, 1.2);
    }
  },
};

const teapot: Drawing = {
  shadow: [58, 42],
  draw(p) {
    rod(p, "84,58 95,53 105,56 109,66 107,78 99,88 86,95", 5.4, "glaze");
    const spout = "36,86 24,80 17,68 13,56! 8,52! 20,48! 25,58 32,66 40,70";
    p.paper(spout);
    p.wash(spout, "glaze", 0.95, "20,84 36,52");
    p.outline(spout, 1.2);
    const pot = "60,44 78,48 90,60 94,76 89,94 78,106 74,110 46,110 41,106 31,94 26,77 30,60 42,48";
    p.paper(pot);
    p.wash(pot, "glaze", 0.95, "80,90 30,36");
    p.wash(
      "84,54 92,66 94,78 88,95 77,106 66,109! 54,109! 70,98 82,80",
      "glazeDeep",
      0.7,
      "92,96 64,74",
    );
    p.wash("38,58 46,53 47,60 40,72 35,76 34,66", "gleam", 0.6);
    p.outline(pot, 1.4);
    // A painted sprig.
    p.ink("52,94 60,84 68,70", 1, "paper");
    p.fur("53,92 61,83 68,70", { length: 8, lean: 50, gap: 5, width: 2.6 }, "paper");
    p.fur("53,92 61,83 68,70", { length: 8, lean: -50, gap: 5, width: 2.6 }, "paper");
    const lid = "42,48 46,40 60,36 74,40 79,48 60,52";
    p.paper(lid);
    p.wash(lid, "glaze", 0.95, "76,50 44,34");
    p.outline(lid, 1.2);
    p.paper("60,26 66,29 65,35 60,37 55,35 54,29");
    p.wash("60,26 66,29 65,35 60,37 55,35 54,29", "glazeDeep", 0.9);
    p.outline("60,26 66,29 65,35 60,37 55,35 54,29", 1.1);
  },
};

const umbrella: Drawing = {
  shadow: [62, 46],
  draw(p) {
    // Lying open on its side: the hollow, the handle, then the canopy.
    const hollow = "34,30 50,36 66,56 80,82 92,108 74,104 54,82 40,56";
    p.paper(hollow);
    p.wash(hollow, "blanketDeep", 0.95);
    p.outline(hollow, 1.3);
    rod(p, "63,69 48,81.5 33,94 25,101 19,103.5 13.5,101 12.5,95 16,91", 2.4, "pack");
    p.ink("62,68 44,54 / 62,68 58,84 / 62,68 74,94 / 62,68 50,42", 0.9);
    const canopy =
      "34,30! 46,18 64,12 84,18 100,34 108,56 107,80 101,97 92,108! 90,94 80,88! 77,74 66,66! 62,50 50,46! 46,36";
    p.paper(canopy);
    p.wash(canopy, "blanket", 0.9, "104,90 40,20");
    p.wash(
      "93,33 104,46 108,62 107,80 101,97 92,108! 90,94 80,88! 92,74 98,54",
      "blanketDeep",
      0.7,
    );
    p.wash("93,33 80,30 62,34 50,46! 62,50 66,66! 78,48", "gleam", 0.35);
    p.outline(canopy, 1.4);
    p.ink("50,46 68,32 93,33 / 66,66 82,44 93,33 / 80,88 94,62 93,33", 1);
    p.ink("93,33 101,26", 2.6, "packDeep");
  },
};

const kite: Drawing = {
  shadow: [56, 40],
  draw(p) {
    p.ink("66,96 78,104 92,100 100,106 110,100", 1.2, "inkSoft");
    for (const bow of [
      "76,103 70,98 72,108! 76,103! 82,99 82,108",
      "98,104 93,99 94,109! 98,104! 104,101 104,110",
    ]) {
      p.wash(bow, "blanket", 0.95);
      p.outline(bow, 0.9);
    }
    const [top, right, bottom, left, middle] = ["44,8!", "90,38!", "66,98!", "16,52!", "53,45!"];
    p.paper(`${top} ${right} ${bottom} ${left}`);
    p.wash(`${top} ${right} ${middle}`, "bill", 0.95, "80,40 40,6");
    p.wash(`${right} ${bottom} ${middle}`, "water", 0.95, "76,70 50,50");
    p.wash(`${bottom} ${left} ${middle}`, "blanket", 0.9, "40,70 60,50");
    p.wash(`${left} ${top} ${middle}`, "paper", 0.9);
    p.ink(`${top} ${middle} ${bottom} / ${left} ${middle} ${right}`, 1.6, "packDeep");
    p.outline(`${top} ${right} ${bottom} ${left}`, 1.4);
    p.ink("28,46 36,36 42,26", 0.8, "inkSoft");
    // The string, wound on a stick.
    p.ink("53,46 40,72 30,92 24,100", 0.9, "inkSoft");
    p.ink("12,108 34,101", 3, "packDeep");
    p.wash("17,102 27,98 31,105 21,110", "paper", 0.95);
    p.ink("18,102 22,109 / 21,101 25,108 / 24,100 28,107", 0.9);
    p.outline("17,102 27,98 31,105 21,110", 1);
  },
};

export const things = { basket, lantern, stool, stoneDish, windChime, teapot, umbrella, kite };
