/** Trees, undergrowth and grass: what the wood is made of. */
import {
  between,
  blade,
  closed,
  dab,
  leaf,
  line,
  many,
  pen,
  seeded,
  sides,
  sketch,
  type Mark,
  type Oval,
  type Point,
  type Random,
} from "./brush";
import type { Tone } from "./palette";

/** How near a thing is decides its paints, how strong its ink is and how big its leaves are. */
export type Depth = "farthest" | "far" | "orchard" | "middle" | "near";

const PAINT: Record<
  Depth,
  { leaf: Tone; shade: Tone; light: Tone; bark: Tone; barkShade: Tone; ink: Tone }
> = {
  farthest: {
    leaf: "far",
    shade: "leafFar",
    light: "farther",
    bark: "far",
    barkShade: "far",
    ink: "far",
  },
  far: {
    leaf: "leafFar",
    shade: "shadeFar",
    light: "lightFar",
    bark: "barkFar",
    barkShade: "shadeFar",
    ink: "inkFar",
  },
  orchard: {
    leaf: "leaf",
    shade: "shadeFar",
    light: "light",
    bark: "bark",
    barkShade: "barkShade",
    ink: "ink",
  },
  middle: {
    leaf: "leaf",
    shade: "shade",
    light: "light",
    bark: "bark",
    barkShade: "barkShade",
    ink: "ink",
  },
  near: {
    leaf: "leafNear",
    shade: "shadeNear",
    light: "lightNear",
    bark: "bark",
    barkShade: "barkShade",
    ink: "ink",
  },
};
const LEAF: Record<Depth, number> = { farthest: 4, far: 4.5, orchard: 3.2, middle: 6.5, near: 9 };

/** A place in an oval. */
export function inOval([x, y, rx, ry]: Oval, r: Random, reach = 1): Point {
  const a = r() * Math.PI * 2;
  const k = Math.sqrt(r()) * reach;
  return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k];
}

/**
 * Leaves, painted in sprays: a few loose wet dabs for the mass, then small dabs fanning out and
 * down from the middle of each spray. Sprays that face the light get the light paint, the ones
 * underneath the dark one, and the sky is left showing between them. Last, the pen picks out one
 * leaf in eight.
 */
export function foliage(masses: readonly Oval[], depth: Depth, key: string, amount = 1): Mark[] {
  const r = seeded(key);
  const p = PAINT[depth];
  const size = LEAF[depth];
  const d = { mass: "", shade: "", leaf: "", light: "", ink: "" };
  for (const o of masses) {
    const sprays = Math.max(2, Math.round(((o[2] * o[3]) / (size * size * 2.6)) * amount));
    for (let i = 0; i < sprays; i++) {
      const [cx, cy] = inOval(o, r);
      const lit =
        -((cy - o[1]) / o[3]) * 0.75 - ((cx - o[0]) / o[2]) * 0.2 + between(r, -0.45, 0.45);
      for (let j = 0; j < 3; j++)
        d.mass += dab(
          cx + between(r, -1.6, 0.6) * size,
          cy + between(r, -0.8, 1) * size,
          size * between(r, 2, 3.4),
          size * between(r, 1, 1.9),
          between(r, -0.5, 0.9),
        );
      for (let j = 0; j < 9; j++) {
        const angle = between(r, -0.7, 3.8);
        const away = size * between(r, 0.2, 1.9);
        const [x, y] = [cx + Math.cos(angle) * away * 1.25, cy + Math.sin(angle) * away * 0.85];
        const len = size * between(r, 0.6, 1.35);
        const v = lit - Math.sin(angle) * 0.35 + between(r, -0.3, 0.3);
        const turn = angle + (Math.cos(angle) > 0 ? 0.35 : -0.35) + between(r, -0.4, 0.4);
        d[v > 0.3 ? "light" : v < -0.2 ? "shade" : "leaf"] += dab(
          x,
          y,
          len,
          len * between(r, 0.5, 0.85),
          turn,
        );
        if (r() < 0.12) d.ink += leaf(x + 0.7, y + 0.5, len * 1.1, len * 0.34, turn);
      }
    }
  }
  const fine = depth !== "middle" && depth !== "near";
  return [
    { d: d.mass, fill: p.shade, opacity: 0.45 },
    { d: d.shade, fill: p.shade, opacity: 0.6 },
    { d: d.leaf, fill: p.leaf, opacity: 0.85 },
    { d: d.light, fill: p.light, opacity: 0.85 },
    ...(depth === "farthest"
      ? []
      : [{ d: d.ink, edge: p.ink, edgeWidth: 0.5, edgeOpacity: fine ? 0.4 : 0.6 }]),
  ];
}

/** Low growth: the same leaves, sitting on the ground with grass at its foot. */
export function bush(masses: readonly Oval[], depth: Depth, key: string): Mark[] {
  const r = seeded(`${key} foot`);
  return [
    ...foliage(
      masses.map(([x, y, rx, ry]): Oval => [x, y - ry * 0.35, rx, ry]),
      depth,
      key,
      1.1,
    ),
    {
      d: masses
        .map(([x, y, rx, ry]) =>
          tufts(
            Math.round(rx / 5),
            5 + ry * 0.4,
            (q) => [x + between(q, -1, 1) * rx, y + ry * between(q, 0.55, 0.8)],
            r,
          ),
        )
        .join(""),
      fill: "grassDeep",
      opacity: 0.75,
    },
  ];
}

export interface Trunk {
  key: string;
  /** From the ground up. */
  spine: readonly Point[];
  width: number;
  /** Branches, each from its fork outward, with its own thickness at the fork. */
  limbs?: readonly { spine: readonly Point[]; width: number }[];
  depth: Depth;
}

/** Bark: pale on the side the light comes from, two washes on the other, a broken fine outline. */
export function trunk({ key, spine, width, limbs = [], depth }: Trunk): Mark[] {
  const r = seeded(key);
  const p = PAINT[depth];
  const far = depth === "far";
  // Far trunks thin away into their leaves; near ones run off the top of the page.
  const wide = (t: number) =>
    width *
    (1 - (far ? 0.75 : 0.42) * t + 1.1 * Math.max(0, 1 - t / 0.09) ** 2) *
    between(r, 0.96, 1.05);
  const [outer, inner] = sides(spine, wide, far ? 22 : 15);
  // The open middle is where the light is, so that side of every trunk is the pale one.
  const [left, right] = spine[0]![0] < 400 ? [outer, inner] : [inner, outer];
  const arms = limbs.map((l) =>
    sides(l.spine, (t) => l.width * (1 - 0.95 * t) * between(r, 0.88, 1.12), 12),
  );
  const band = (a: readonly Point[], b: readonly Point[]) => closed([...a, ...[...b].reverse()]);
  // `right` is the light side. How far across the trunk: 0 at the light side, 1 at the dark.
  const across = (i: number, k: number): Point => {
    const [a, b] = [right[i]!, left[i]!];
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  };
  const dark = (k: number, wobble: number) =>
    band(
      left.map((_, i) => across(i, k + between(r, -wobble, wobble))),
      left.map((_, i) => across(i, 1.03)),
    );
  const under = arms
    .map((arm) => (arm[0][1]![1] > arm[1][1]![1] ? arm : ([arm[1], arm[0]] as const)))
    .map(([low, high]) =>
      band(
        low.map((q, i): Point => [(q[0] + high[i]![0]) / 2, (q[1] + high[i]![1]) / 2]),
        low,
      ),
    )
    .join("");
  const marks: Mark[] = [
    {
      d: leaf(spine[0]![0] - width * 1.7, spine[0]![1] + 1, width * 3.4, width * 0.42, 0),
      fill: "grassDeep",
      opacity: 0.45,
    },
    {
      d: band(outer, inner) + arms.map(([a, b]) => band(a, b)).join(""),
      fill: p.bark,
      opacity: 0.95,
    },
    { d: dark(0.36, 0.12), fill: p.barkShade, opacity: 0.22 },
    { d: dark(0.68, 0.14) + under, fill: p.barkShade, opacity: 0.34 },
    {
      d: band(
        right,
        right.map((_, i) => across(i, between(r, 0.08, 0.2))),
      ),
      fill: "rim",
      opacity: 0.5,
    },
  ];
  if (far) {
    marks.push({ d: sketch(left, 0.7, r) + sketch(right, 0.5, r), fill: p.ink, opacity: 0.6 });
    return marks;
  }
  const rows = left.length - 1;
  const inPlace = (i: number) => Math.max(0, Math.min(rows, i));
  marks.push(
    {
      d: many(Math.round(rows * 1.3), () => {
        const i = Math.floor(r() * rows * 0.6);
        const [x, y] = across(i, between(r, 0.1, 0.95));
        return dab(x, y, width * between(r, 0.12, 0.3), width * 0.12, between(r, -1.9, -1.2));
      }),
      fill: "moss",
      opacity: 0.4,
    },
    {
      d:
        sketch(right, 0.9, r) +
        sketch(left, 1.25, r) +
        // A branch is only outlined once it is clear of the trunk.
        arms.map(([a, b]) => sketch(a.slice(2), 1.1, r) + sketch(b.slice(2), 0.7, r)).join("") +
        // Long cracks that follow the trunk, closer together toward the dark side.
        many(Math.round(width * 0.6), () => {
          const i = Math.floor(r() * (rows - 2));
          const k = 1 - r() ** 1.5 * 0.92;
          const long = 2 + Math.floor(r() * 3);
          return sketch(
            Array.from({ length: long }, (_, j) =>
              across(inPlace(i + j), k + between(r, -0.035, 0.035)),
            ),
            0.55,
            r,
            3,
          );
        }) +
        many(Math.round(rows * 2), () => {
          const i = Math.floor(r() * rows);
          const q = across(i, between(r, 0.72, 0.84));
          return pen([q, [q[0] + (left[i]![0] - right[i]![0]) * 0.15, q[1] - 2.5]], 0.5, r, 6);
        }),
      fill: p.ink,
      opacity: 0.78,
    },
    // Grass at its foot, so that it grows out of the ground.
    {
      d: tufts(
        Math.round(4 + width * 0.35),
        5 + width * 0.24,
        (q) => [
          spine[0]![0] + between(q, -1, 1) * width * 1.05,
          spine[0]![1] + between(q, 0, width * 0.14 + 1),
        ],
        r,
      ),
      fill: "grassDeep",
      opacity: 0.9,
    },
  );
  return marks;
}

/** Fronds of a fern fanning out from (x, y). */
export function fern(
  x: number,
  y: number,
  size: number,
  r: Random,
  fronds = 6,
): { leaves: string; ribs: string } {
  let leaves = "";
  let ribs = "";
  for (let i = 0; i < fronds; i++) {
    const out = (i - (fronds - 1) / 2) / (fronds / 2);
    let a = -Math.PI / 2 + out * 0.9 + between(r, -0.12, 0.12);
    const len = size * between(r, 0.75, 1.05);
    const bend = out * between(r, 0.7, 1.1);
    const steps = 11;
    let [px, py] = [x + out * size * 0.05, y];
    const spine: Point[] = [[px, py]];
    for (let j = 1; j <= steps; j++) {
      px += (Math.cos(a) * len) / steps;
      py += (Math.sin(a) * len) / steps;
      a += bend / steps;
      spine.push([px, py]);
      const l = len * 0.24 * Math.sin(Math.PI * (0.16 + 0.8 * (j / steps)));
      if (j > 1)
        for (const s of [-1, 1])
          leaves += dab(px, py, l + 1.5, s * (l * 0.42 + 1), a + s * between(r, 0.8, 1.1));
    }
    ribs += line(spine);
  }
  return { leaves, ribs };
}

/** Tufts of grass, a few blades each. `where` gives the root of each tuft. */
export function tufts(
  count: number,
  height: number,
  where: (r: Random) => Point,
  r: Random,
): string {
  return many(count, () => {
    const [x, y] = where(r);
    const blades = 3 + Math.floor(r() * 3);
    return many(blades, (i) =>
      blade(
        x + (i - 2) * height * 0.13,
        y + r() * 1.5,
        height * between(r, 0.55, 1.1),
        (i - 1.5) * height * 0.2 + between(r, -2, 2),
        height * 0.07 + 0.5,
      ),
    );
  });
}

/** A distant wood: plain trunks standing in mist, each a little out of true. */
export function stems(
  count: number,
  x0: number,
  x1: number,
  top: number,
  base: number,
  width: number,
  r: Random,
): string {
  return many(count, (i) => {
    const x = x0 + ((i + between(r, 0.1, 0.9)) / count) * (x1 - x0);
    const w = (width * between(r, 0.5, 1.3)) / 2;
    const foot = base + between(r, -5, 4);
    const [bend, lean] = [x + between(r, -4, 4), x + between(r, -7, 7)];
    const waist = (foot + top) / 2;
    const xy = (a: number, b: number) => `${Math.round(a * 10) / 10} ${Math.round(b)}`;
    return `M${xy(x - w, foot)}Q${xy(bend - w * 0.8, waist)} ${xy(lean - w * 0.5, top)}L${xy(lean + w * 0.5, top)}Q${xy(bend + w * 0.8, waist)} ${xy(x + w, foot)}Z`;
  });
}
