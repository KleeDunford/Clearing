/** Trees, undergrowth and grass: what the wood is made of. */
import {
  between,
  blade,
  closed,
  dab,
  leaf,
  line,
  many,
  oval,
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
type Depth = "farthest" | "far" | "orchard" | "middle";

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
};
const LEAF: Record<Depth, number> = { farthest: 4, far: 4.5, orchard: 3.2, middle: 6.5 };

/** A place in an oval. */
function inOval([x, y, rx, ry]: Oval, r: Random, reach = 1): Point {
  const a = r() * Math.PI * 2;
  const k = Math.sqrt(r()) * reach;
  return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k];
}

/** A loose blot of wet paint, no two alike. */
const blot = (x: number, y: number, size: number, r: Random) =>
  closed(
    oval(0, 0, size * between(r, 0.8, 1.5), size * between(r, 0.6, 1.15), 7).map(
      ([a, b]): Point => {
        const k = between(r, 0.55, 1.35);
        return [Math.round(x + a * k), Math.round(y + b * k)];
      },
    ),
  );

/**
 * Leaves, painted in sprays. First loose wet blots for the mass, darker where the light does not
 * reach. Then small dabs fanning out and down from the middle of each spray: those that face the
 * light get the light paint, the ones underneath the dark one, and the sky is left showing between
 * them. Last, the pen picks out one leaf in eight.
 */
export function foliage(masses: readonly Oval[], depth: Depth, key: string, amount = 1): Mark[] {
  const r = seeded(key);
  const p = PAINT[depth];
  const size = LEAF[depth];
  const d = { mass: "", under: "", shade: "", leaf: "", light: "", ink: "" };
  for (const o of masses) {
    const sprays = Math.max(2, Math.round(((o[2] * o[3]) / (size * size * 2.9)) * amount));
    for (let i = 0; i < sprays; i++) {
      const [cx, cy] = inOval(o, r);
      const lit =
        -((cy - o[1]) / o[3]) * 0.75 - ((cx - o[0]) / o[2]) * 0.2 + between(r, -0.45, 0.45);
      for (let j = 0; j < 2; j++)
        d.mass += blot(
          cx + between(r, -1.3, 1.3) * size,
          cy + between(r, -0.7, 0.7) * size,
          size * between(r, 0.8, 1.5),
          r,
        );
      if (lit < 0.15) d.under += blot(cx, cy + size * 0.4, size * between(r, 0.8, 1.5), r);
      for (let j = 0; j < 8; j++) {
        const angle = between(r, -0.7, 3.8);
        const away = size * between(r, 0.2, 2.1);
        const [x, y] = [cx + Math.cos(angle) * away * 1.25, cy + Math.sin(angle) * away * 0.85];
        const len = size * between(r, 0.5, 1.2);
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
  return [
    { d: d.mass, fill: p.leaf, opacity: 0.42 },
    { d: d.under, fill: p.shade, opacity: 0.4 },
    { d: d.shade, fill: p.shade, opacity: 0.6 },
    { d: d.leaf, fill: p.leaf, opacity: 0.85 },
    { d: d.light, fill: p.light, opacity: 0.8 },
    ...(depth === "farthest"
      ? []
      : [{ d: d.ink, edge: p.ink, edgeWidth: 0.5, edgeOpacity: depth === "middle" ? 0.6 : 0.4 }]),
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
  /** From the ground up. */
  spine: readonly Point[];
  width: number;
  /** Branches, each from its fork outward, with its own thickness at the fork. */
  limbs?: readonly { spine: readonly Point[]; width: number }[];
}

const band = (a: readonly Point[], b: readonly Point[]) => closed([...a, ...[...b].reverse()]);

/**
 * Trees standing at one depth, all in the same few paths. Bark is a pale wash with darker ones
 * laid over the side away from the light, then the pen: a broken outline, long cracks that follow
 * the trunk, and hatching round its dark side.
 */
export function trunks(list: readonly Trunk[], depth: Depth, key: string): Mark[] {
  const r = seeded(key);
  const p = PAINT[depth];
  const far = depth === "far";
  const d = { foot: "", bark: "", half: "", dark: "", rim: "", moss: "", ink: "", grass: "" };
  for (const { spine, width, limbs = [] } of list) {
    // A tree that ends on the page thins away into its leaves; the others run off the top.
    const thins = spine[spine.length - 1]![1] > 0 ? 0.88 : 0.42;
    const wide = (t: number) =>
      width * (1 - thins * t + 1.1 * Math.max(0, 1 - t / 0.09) ** 2) * between(r, 0.95, 1.06);
    const [outer, inner] = sides(spine, wide, far ? 16 : 11);
    // The open middle is where the light is, so that side of every trunk is the pale one.
    const [dark, light] = spine[0]![0] < 400 ? [outer, inner] : [inner, outer];
    const arms = limbs.map((l) =>
      sides(l.spine, (t) => l.width * (1 - 0.95 * t) * between(r, 0.88, 1.12), 12),
    );
    /** A place across the trunk, `i` steps up it: 0 at the light side, 1 at the dark. */
    const across = (i: number, k: number): Point => {
      const [a, b] = [light[Math.min(i, light.length - 1)]!, dark[Math.min(i, dark.length - 1)]!];
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    };
    const shaded = (from: number, wobble: number) =>
      band(
        dark.map((_, i) => across(i, from + between(r, -wobble, wobble))),
        dark.map((_, i) => across(i, 1.03)),
      );
    const [x, y] = spine[0]!;
    d.foot += leaf(x - width * 1.7, y + 1, width * 3.4, width * 0.42, 0);
    d.bark += band(outer, inner);
    d.half += shaded(0.4, 0.2);
    d.dark += shaded(0.7, 0.18);
    d.rim += band(
      light,
      light.map((_, i) => across(i, between(r, 0.04, 0.2))),
    );
    d.ink += sketch(light, far ? 0.5 : 0.9, r) + sketch(dark, far ? 0.7 : 1.25, r);
    for (const [a, b] of arms) {
      d.bark += band(a, b);
      const low = a[1]![1] > b[1]![1] ? a : b;
      const mid = a.map((q, i): Point => [(q[0] + b[i]![0]) / 2, (q[1] + b[i]![1]) / 2]);
      d.dark += band(mid, low);
      // A branch is only outlined once it is clear of the trunk.
      if (!far) d.ink += sketch(a.slice(2), 1, r) + sketch(b.slice(2), 0.7, r);
    }
    const rows = dark.length - 1;
    const side = Math.sign(dark[0]![0] - light[0]![0]);
    // Hatching in loose groups, with bare bark between them.
    for (let i = 0; i < rows; i++) {
      if (r() < 0.25) continue;
      const lines = Math.round(between(r, 2, far ? 3 : 5));
      for (let j = 0; j < lines; j++) {
        const [hx, hy] = across(i, between(r, 0.98, 1.02));
        const long = width * (1 - 0.4 * (i / rows)) * between(r, 0.16, 0.42);
        const up = hy - (j * 11) / lines;
        d.ink += dab(hx, up, long, 0.55, side > 0 ? Math.PI + 0.25 : -0.25);
      }
    }
    if (far) continue;
    d.moss += many(Math.round(rows * 1.3), () => {
      const [mx, my] = across(Math.floor(r() * rows * 0.6), between(r, 0.1, 0.95));
      return dab(mx, my, width * between(r, 0.12, 0.3), width * 0.12, between(r, -1.9, -1.2));
    });
    d.ink += many(Math.round(width * 0.6), () => {
      const from = Math.floor(r() * (rows - 2));
      const k = 1 - r() ** 1.5 * 0.92;
      const crack = Array.from({ length: 3 + Math.floor(r() * 3) }, (_, j) =>
        across(from + j, k + between(r, -0.035, 0.035)),
      );
      return sketch(crack, 0.55, r, 3);
    });
    // Grass at its foot, so that it grows out of the ground.
    d.grass += tufts(
      Math.round(4 + width * 0.35),
      5 + width * 0.24,
      (q) => [x + between(q, -1, 1) * width * 1.05, y + between(q, 0, width * 0.14 + 1)],
      r,
    );
  }
  return [
    { d: d.foot, fill: "grassDeep", opacity: 0.45 },
    { d: d.bark, fill: p.bark, opacity: 0.95 },
    { d: d.half, fill: p.barkShade, opacity: 0.24 },
    { d: d.dark, fill: p.barkShade, opacity: 0.32 },
    { d: d.rim, fill: "rim", opacity: far ? 0.35 : 0.45 },
    { d: d.ink, fill: p.ink, opacity: far ? 0.6 : 0.78 },
    ...(far
      ? []
      : ([
          { d: d.moss, fill: "moss", opacity: 0.4 },
          { d: d.grass, fill: "grassDeep", opacity: 0.9 },
        ] satisfies Mark[])),
  ];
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
