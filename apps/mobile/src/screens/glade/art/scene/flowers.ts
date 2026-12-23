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

/** Roots for `count` plants in a patch, the farthest first so that near ones overlap them. */
function roots({ x, y, scale }: FlowerPatch, count: number, r: Random): Point[] {
  return Array.from({ length: count }, (): Point => {
    const a = r() * Math.PI * 2;
    const k = Math.sqrt(r());
    return [x + Math.cos(a) * k * 34 * scale, y - 4 * scale + Math.sin(a) * k * 9 * scale];
  }).sort((p, q) => p[1] - q[1]);
}

type Draw = (at: Point[], s: number, r: Random) => Mark[];

const bluebells: Draw = (at, s, r) => {
  let [stems, bells, dark, leaves] = ["", "", "", ""];
  for (const [x, y] of at) {
    const side = r() < 0.5 ? -1 : 1;
    const h = between(r, 17, 25) * s;
    leaves += many(3, () => blade(x, y, h * between(r, 0.5, 0.75), between(r, -9, 9) * s, 2.4 * s));
    stems += `M${x.toFixed(1)} ${y.toFixed(1)}q0 ${(-h * 0.8).toFixed(1)} ${(side * 6 * s).toFixed(1)} ${(-h).toFixed(1)}`;
    for (let i = 0; i < 5; i++) {
      const t = 0.5 + i * 0.12;
      const [bx, by] = [x + side * (6 * t ** 3 + 1.6) * s, y - h * (t + 0.02)];
      const bell = leaf(bx, by, 5 * s, 2.1 * s, Math.PI / 2 - side * 0.35);
      if (i % 2) dark += bell;
      else bells += bell;
    }
  }
  return [
    { d: leaves, fill: "leafNear", opacity: 0.75 },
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

const KINDS: Record<string, { draw: Draw; count: number }> = {
  bluebells: { draw: bluebells, count: 17 },
  primroses: { draw: primroses, count: 14 },
  poppies: { draw: poppies, count: 16 },
  heather: { draw: heather, count: 18 },
};

/** Nothing for a kind it does not know. A patch number past the end starts again from the first. */
export function flowers(list: readonly { kind: string; patch: number }[]): Mark[] {
  const count = FLOWER_PATCHES.length;
  return list
    .map(({ kind, patch }) => ({
      kind: KINDS[kind],
      name: kind,
      at: FLOWER_PATCHES[((patch % count) + count) % count]!,
    }))
    .sort((a, b) => a.at.y - b.at.y)
    .flatMap(({ kind, name, at }) => {
      if (!kind) return [];
      const r = seeded(`${name} ${at.x}`);
      return [
        {
          d: leaf(at.x - 40 * at.scale, at.y - 1, 80 * at.scale, 12 * at.scale, 0),
          fill: "grassDeep",
          opacity: 0.28,
        } satisfies Mark,
        ...kind.draw(roots(at, kind.count, r), at.scale, r),
      ];
    });
}
