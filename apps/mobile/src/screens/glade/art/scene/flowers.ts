/** Flowers of a season, planted in patches. */
import { FLOWER_PATCHES, type FlowerPatch } from "./anchors";
import {
  between,
  blade,
  dab,
  dot,
  leaf,
  line,
  many,
  seeded,
  type Mark,
  type Point,
  type Random,
} from "./brush";
import { tufts } from "./wood";

/**
 * Roots for `count` plants in a drift: close together in the middle and straying at its ends, the
 * farthest first so that near ones overlap them.
 */
function roots({ x, y, scale }: FlowerPatch, count: number, r: Random): Point[] {
  return Array.from({ length: count }, (): Point => {
    const a = r() * Math.PI * 2;
    const k = r() ** 0.8;
    return [x + Math.cos(a) * k * 46 * scale, y - 6 * scale + Math.sin(a) * k * 12 * scale];
  }).sort((p, q) => p[1] - q[1]);
}

type Draw = (at: Point[], s: number, r: Random) => Mark[];

/** A bell hanging from this point: narrow where it is held, its rim turned out. */
const bell = (x: number, y: number, s: number, side: number) => {
  const n = (v: number) => (v * s).toFixed(1);
  const lean = side * 0.9;
  return (
    `M${x.toFixed(1)} ${y.toFixed(1)}c${n(-2.4)} ${n(0.4)} ${n(lean - 1.9)} ${n(3.2)} ${n(lean - 3)} ${n(5.6)}` +
    `l${n(1.7)} ${n(-0.7)} ${n(1.3)} ${n(1.1)} ${n(1.3)} ${n(-1.1)} ${n(1.7)} ${n(0.7)}` +
    `c${n(-1.1)} ${n(-2.4)} ${n(-0.6)} ${n(-5.2)} ${n(-3 - lean)} ${n(-5.6)}z`
  );
};

const bluebells: Draw = (at, s, r) => {
  let [stems, bells, dark, leaves] = ["", "", "", ""];
  for (const [x, y] of at.filter((_, i) => i % 5 !== 0)) {
    const side = r() < 0.5 ? -1 : 1;
    const h = between(r, 18, 27) * s;
    leaves += many(3, () => blade(x, y, h * between(r, 0.5, 0.75), between(r, -9, 9) * s, 2.4 * s));
    // Up, and over at the top with the weight of them.
    stems += `M${x.toFixed(1)} ${y.toFixed(1)}q0 ${(-h * 1.05).toFixed(1)} ${(side * 8 * s).toFixed(1)} ${(-h).toFixed(1)}`;
    for (let i = 0; i < 4; i++) {
      const t = 0.42 + i * 0.19;
      const [bx, by] = [x + side * 8 * t * t * s, y - h * (2.1 * t - 1.1 * t * t)];
      const one = bell(bx + side * 0.8 * s, by, s * (1.08 - i * 0.1), side);
      if (i % 2) dark += one;
      else bells += one;
    }
  }
  return [
    { d: leaves, fill: "leaf", opacity: 0.85 },
    { d: stems, edge: "shade", edgeWidth: 0.8 * s },
    { d: dark, fill: "bluebellShade", opacity: 0.95 },
    { d: bells, fill: "bluebell" },
  ];
};

const primroses: Draw = (at, s, r) => {
  let [leaves, petals, hearts] = ["", "", ""];
  for (const [x, y] of at) {
    leaves += many(4, (i) =>
      leaf(x, y, between(r, 7, 11) * s, 2.6 * s, -Math.PI * (0.05 + i * 0.3)),
    );
    for (let k = 0; k < 2; k++) {
      const [fx, fy] = [x + between(r, -6, 6) * s, y - between(r, 4, 9) * s];
      const turn = r() * 6;
      petals += many(5, (i) =>
        dot(
          fx + Math.cos(turn + i * 1.257) * 1.9 * s,
          fy + Math.sin(turn + i * 1.257) * 1.5 * s,
          1.5 * s,
        ),
      );
      hearts += dot(fx, fy, 0.95 * s);
    }
  }
  return [
    { d: leaves, fill: "leaf", opacity: 0.9, edge: "shade", edgeWidth: 0.4, edgeOpacity: 0.6 },
    { d: petals, fill: "primrose" },
    { d: hearts, fill: "primroseHeart" },
  ];
};

const poppies: Draw = (at, s, r) => {
  let [stems, leaves, petals, folds, hearts] = ["", "", "", "", ""];
  for (const [x, y] of at.filter((_, i) => i % 3 !== 0)) {
    const h = between(r, 14, 25) * s;
    const lean = between(r, -5, 5) * s;
    const [fx, fy] = [x + lean, y - h];
    stems += line([
      [x, y],
      [x + lean * 0.3, y - h * 0.55],
      [fx, fy],
    ]);
    leaves += many(4, () =>
      dab(
        x + lean * 0.2,
        y - h * between(r, 0, 0.35),
        between(r, 5, 9) * s,
        2 * s,
        between(r, -2.8, -0.3),
      ),
    );
    petals += many(4, (i) =>
      leaf(fx, fy + 2.4 * s, between(r, 6.6, 8) * s, 4.6 * s, -2.75 + i * 0.78),
    );
    folds += line([
      [fx - 4 * s, fy - 1.6 * s],
      [fx - 0.6 * s, fy + 1.4 * s],
      [fx + 3.8 * s, fy - 2 * s],
    ]);
    hearts += dot(fx, fy + 0.6 * s, 1.2 * s);
  }
  return [
    { d: leaves, fill: "leaf", opacity: 0.85 },
    { d: stems, edge: "shade", edgeWidth: 0.8 * s },
    { d: petals, fill: "poppy", opacity: 0.94 },
    { d: folds, edge: "poppyHeart", edgeWidth: 0.4, edgeOpacity: 0.45 },
    { d: hearts, fill: "poppyHeart", opacity: 0.85 },
  ];
};

const heather: Draw = (at, s, r) => {
  let [sprigs, light, dark] = ["", "", ""];
  for (const [x, y] of at) {
    for (let k = 0; k < 3; k++) {
      const h = between(r, 11, 19) * s;
      const lean = between(r, -7, 7) * s;
      sprigs += line([
        [x, y],
        [x + lean, y - h],
      ]);
      for (let i = 0; i < 6; i++) {
        const t = 0.38 + i * 0.115;
        const bud = dab(
          x + lean * t,
          y - h * t,
          between(r, 2, 3.2) * s,
          1.5 * s,
          between(r, -2.7, -0.4),
        );
        if (r() < 0.45) dark += bud;
        else light += bud;
      }
    }
  }
  return [
    { d: sprigs, edge: "shade", edgeWidth: 0.8 * s, edgeOpacity: 0.9 },
    { d: dark, fill: "heatherShade", opacity: 0.95 },
    { d: light, fill: "heather" },
  ];
};

const KINDS = new Map<string, { draw: Draw; count: number }>([
  ["bluebells", { draw: bluebells, count: 24 }],
  ["primroses", { draw: primroses, count: 20 }],
  ["poppies", { draw: poppies, count: 26 }],
  ["heather", { draw: heather, count: 24 }],
]);

/**
 * A patch number past the end starts again from the first. What it cannot draw it leaves out: the
 * list may come from a damaged backup, or from a newer app that has more flowers.
 */
export function flowers(list: readonly { kind: string; patch: number }[]): Mark[] {
  const count = FLOWER_PATCHES.length;
  return list
    .flatMap(({ kind, patch }) => {
      const plant = KINDS.get(kind);
      const at = FLOWER_PATCHES[((patch % count) + count) % count];
      return plant && at ? [{ ...plant, kind, at }] : [];
    })
    .sort((a, b) => a.at.y - b.at.y)
    .flatMap(({ draw, count: plants, kind, at }) => {
      const r = seeded(`${kind} ${at.x}`);
      return [
        {
          d: tufts(16, 11 * at.scale, () => roots(at, 1, r)[0]!, r),
          fill: "grassDeep",
          opacity: 0.6,
        } satisfies Mark,
        ...draw(roots(at, plants, r), at.scale * 0.82, r),
      ];
    });
}
