/**
 * A pen and a brush. Drawings are written as plain paths; these give them the uneven line of a
 * fountain pen and the loose edge of watercolour. The same path always comes out the same.
 *
 * Paths use four commands, all absolute, on a 120 by 120 sheet:
 *   M x y            lift the pen and start here
 *   L x y …          straight to each point
 *   R x y …          one smooth curve through every point
 *   Z                back to the start
 * A new L or R starts at a corner, so "R … R …" makes a point where the two meet.
 */
type Point = readonly [number, number];
/** One run of the pen between corners. `open` ends are where the pen landed or lifted. */
interface Stroke {
  points: Point[];
  openStart: boolean;
  openEnd: boolean;
}

const STEP = 1.5;
const between = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** Smooth noise from -1 to 1. */
function noise(x: number, seed: number): number {
  const at = (i: number) => {
    const s = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
    return (s - Math.floor(s)) * 2 - 1;
  };
  const i = Math.floor(x);
  const f = x - i;
  const ease = f * f * (3 - 2 * f);
  return at(i) * (1 - ease) + at(i + 1) * ease;
}

/** A Catmull-Rom curve through the points. */
function curve(points: Point[]): Point[] {
  const out: Point[] = [points[0]!];
  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i]!;
    const p2 = points[i + 1]!;
    const p0 = points[i - 1] ?? p1;
    const p3 = points[i + 2] ?? p2;
    const steps = Math.max(2, Math.ceil(between(p1, p2) / STEP));
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const mix = (axis: 0 | 1) =>
        0.5 *
        (2 * p1[axis] +
          (p2[axis] - p0[axis]) * t +
          (2 * p0[axis] - 5 * p1[axis] + 4 * p2[axis] - p3[axis]) * t * t +
          (3 * p1[axis] - p0[axis] - 3 * p2[axis] + p3[axis]) * t * t * t);
      out.push([mix(0), mix(1)]);
    }
  }
  return out;
}

function strokes(d: string): Stroke[] {
  const out: Stroke[] = [];
  let start: Point = [0, 0];
  let here: Point = [0, 0];
  let fresh = true;
  const add = (points: Point[]) => {
    if (!fresh && out.length) out[out.length - 1]!.openEnd = false;
    out.push({ points: curve(points), openStart: fresh, openEnd: true });
    fresh = false;
    here = points[points.length - 1]!;
  };
  for (const [, letter, rest] of d.matchAll(/([MLRZ])([^MLRZ]*)/g)) {
    const n = (rest!.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    const points: Point[] = [];
    for (let i = 0; i + 1 < n.length; i += 2) points.push([n[i]!, n[i + 1]!]);
    if (letter === "M") {
      here = start = points[0]!;
      fresh = true;
    } else if (letter === "L") {
      for (const p of points) add([here, p]);
    } else if (letter === "R") {
      add([here, ...points]);
    } else if (between(here, start) > 0.01) {
      add([here, start]);
    }
  }
  return out;
}

const text = (points: Point[]) =>
  "M" + points.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L") + "Z";

function inkStroke({ points, openStart, openEnd }: Stroke, width: number, seed: number): string {
  const along = [0];
  for (let i = 1; i < points.length; i++)
    along.push(along[i - 1]! + between(points[i - 1]!, points[i]!));
  const length = along[along.length - 1]!;
  const left: Point[] = [];
  const right: Point[] = [];
  points.forEach(([x, y], i) => {
    const s = along[i]!;
    const a = points[Math.max(0, i - 1)]!;
    const b = points[Math.min(points.length - 1, i + 1)]!;
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const nx = -Math.sin(angle);
    const ny = Math.cos(angle);
    // The hand wanders, but still lands where it meant to.
    const steady = Math.min(1, s / 8, (length - s) / 8);
    const drift = (noise(s / 13, seed) * 0.5 + noise(s / 5, seed + 9) * 0.12) * steady;
    // Lighter as the pen lands, swelling with pressure, thinnest as it lifts.
    const land = openStart ? Math.min(1, 0.6 + s / 12) : 1;
    const lift = openEnd ? Math.min(1, 0.35 + (length - s) / 16) : 1;
    const half = (width / 2) * (1 + noise(s / 11, seed + 4) * 0.32) * land * lift;
    left.push([x + nx * (drift + half), y + ny * (drift + half)]);
    right.push([x + nx * (drift - half), y + ny * (drift - half)]);
  });
  const back = right.reverse();
  return text([...left, ...cap(left.at(-1)!, back[0]!), ...back, ...cap(back.at(-1)!, left[0]!)]);
}

/** A rounded end between the two edges of a line. */
function cap(a: Point, b: Point): Point[] {
  const [cx, cy] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const r = between(a, b) / 2;
  const angle = Math.atan2(a[1] - cy, a[0] - cx);
  return [0.25, 0.5, 0.75].map((t) => [
    cx + Math.cos(angle - Math.PI * t) * r,
    cy + Math.sin(angle - Math.PI * t) * r,
  ]);
}

/** An uneven pen line along the path, as one shape to fill. */
export function pen(d: string, width: number, seed = 1): string {
  return strokes(d)
    .map((stroke, i) => inkStroke(stroke, width, seed + i * 17))
    .join("");
}

/** Water doesn't hold a corner. */
function soften(points: Point[]): Point[] {
  const reach = 3;
  return points.map((_, i) => {
    let [x, y] = [0, 0];
    for (let k = -reach; k <= reach; k++) {
      const [px, py] = points[(i + k + points.length) % points.length]!;
      x += px;
      y += py;
    }
    return [x / (2 * reach + 1), y / (2 * reach + 1)];
  });
}

/** A loose patch of colour inside the path. `spread` is how far its edge strays. */
export function brush(d: string, spread: number, seed = 1): string {
  return patches(d)
    .map((sharp, p) => {
      const points = soften(sharp);
      const edge = points.reduce((sum, p, i) => sum + (i ? between(points[i - 1]!, p) : 0), 0);
      // A big patch is laid with a bigger brush, so its edge wanders slowly instead of rippling.
      const reach = Math.max(9, edge / 14);
      // Over the last stretch it wanders back to where it began, so that no step shows there.
      const astray = (s: number, on: number) => {
        const home = Math.max(0, 1 - (edge - s) / (edge * 0.2));
        return noise(s / reach, on) * (1 - home) + noise(0, on) * home;
      };
      let s = 0;
      return text(
        points.map(([x, y], i) => {
          s += i ? between(points[i - 1]!, [x, y]) : 0;
          return [x + astray(s, seed + p) * spread, y + astray(s, seed + p + 50) * spread];
        }),
      );
    })
    .join("");
}

/** Everything the pen draws before it lifts, as one shape each time. */
function patches(d: string): Point[][] {
  const out: Point[][] = [];
  for (const { points, openStart } of strokes(d)) {
    if (openStart) out.push([]);
    out[out.length - 1]!.push(...points);
  }
  return out;
}

/** Filled right up to its edge, for something as small as an eye. */
export const blot = (d: string): string => patches(d).map(text).join("");

/**
 * Short hairs along a path, each a flick of the pen: this long, leaning this many degrees off the
 * line to its left, about this far apart. For fur, feathers and spines.
 */
export function hairs(d: string, length: number, lean = 30, gap = 5, seed = 1): string {
  let out = "";
  strokes(d).forEach(({ points }, run) => {
    let gone = 0;
    let next = gap * 0.4;
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i]!;
      const [px, py] = points[i - 1]!;
      gone += between([x, y], [px, py]);
      if (gone < next) continue;
      const chance = noise(gone * 1.7 + run * 31, seed);
      next += gap * (1 + chance * 0.45);
      const along = Math.atan2(y - py, x - px) - ((lean + chance * 14) * Math.PI) / 180;
      const far = length * (1 + noise(gone * 2.3 + run * 13, seed + 3) * 0.4);
      const bow = far * 0.1;
      const at = (part: number, aside: number) =>
        `${(x + Math.cos(along) * far * part - Math.sin(along) * aside).toFixed(1)} ` +
        (y + Math.sin(along) * far * part + Math.cos(along) * aside).toFixed(1);
      out += `M${at(0, 0)}R${at(0.55, -bow)} ${at(1, 0)}`;
    }
  });
  return out;
}

/** An oval, or part of one, in degrees clockwise from the right. */
export function oval(cx: number, cy: number, rx: number, ry: number, from = 0, to = 360): string {
  const steps = Math.max(4, Math.ceil(Math.abs(to - from) / 30));
  const points = Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return `${(cx + Math.cos(a) * rx).toFixed(1)} ${(cy + Math.sin(a) * ry).toFixed(1)}`;
  });
  return `M${points[0]}R${points.slice(1).join(" ")}`;
}

/** The same path, mirrored left to right across the sheet. */
export function mirror(d: string): string {
  let odd = false;
  return d.replace(/[MLRZ]|-?\d*\.?\d+/g, (token) => {
    if (/[MLRZ]/.test(token)) {
      odd = false;
      return token;
    }
    odd = !odd;
    return odd ? String(120 - Number(token)) : token;
  });
}

/** The smallest box round these finished outlines: left, top, width, height. */
export function bounds(d: string): [number, number, number, number] {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  const n = d.match(/-?\d*\.?\d+/g) ?? [];
  for (let i = 0; i + 1 < n.length; i += 2) {
    const [x, y] = [Number(n[i]), Number(n[i + 1])];
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  return [left, top, right - left, bottom - top];
}
