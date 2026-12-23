/**
 * The brush and the pen. Everything in the scene is made from these few strokes.
 *
 * Three ideas make it look painted by hand:
 *  - a wash is the same ragged shape laid down several times, thinly, each a little different, so
 *    its edge is soft in some places and hard in others, as wet paint is on paper;
 *  - leaves are many small dabs of the brush, not one outline;
 *  - an ink line is a thin filled shape, not a stroke, so its width can swell and taper.
 *
 * Many strokes of one color are joined into a single path, so there is a lot of drawing in the
 * picture and few nodes. Every wobble comes from core's seeded draws: the same picture every time.
 */
import { hash } from "@clearing/core";
import type { Tone } from "./palette";

export type Point = readonly [x: number, y: number];
/** A place and a size: a tree, a stone, a shadow. */
export type Sized = readonly [x: number, y: number, size: number];
export type Oval = readonly [x: number, y: number, rx: number, ry: number];

/** Coordinates are written "x y, x y, …": a whole outline on one line is easier to see and change. */
const table = <T>(text: string) => text.split(", ").map((row) => row.split(" ").map(Number) as T);
export const points = (text: string) => table<Point>(text);
export const sized = (text: string) => table<Sized>(text);
export const ovals = (text: string) => table<Oval>(text);

/** A color that thins out: down the page between two heights, or outward from a shape's middle. */
export interface Fade {
  /** [y at the start, y at the end]. Left out, the fade runs from the middle to the rim. */
  down?: readonly [number, number];
  stops: readonly (readonly [at: number, tone: Tone, opacity: number])[];
}

/** One painted shape. Colors are names in the palette, so all four phases share one drawing. */
export interface Mark {
  d: string;
  fill?: Tone | Fade;
  /** 0 to 1. */
  opacity?: number;
  /** A drawn edge: the darker rim where a wash has pooled, or a plain line when there is no fill. */
  edge?: Tone;
  edgeWidth?: number;
  edgeOpacity?: number;
}

/**
 * A run of seeded numbers in [0, 1). Core's hash turns the name into the seed; after that a small
 * integer step is enough, because one picture needs tens of thousands of these.
 */
export type Random = () => number;
export function seeded(key: string): Random {
  let state = hash(key);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const between = (r: Random, low: number, high: number) => low + (high - low) * r();

const n = (v: number) => Math.round(v * 10) / 10;
const at = (x: number, y: number) => `${n(x)} ${n(y)}`;

export const polygon = (points: readonly Point[]) =>
  `M${points.map((p) => at(p[0], p[1])).join("L")}Z`;

/** A soft closed line through the points' midpoints. */
export function closed(points: readonly Point[]): string {
  const [last, first] = [points[points.length - 1]!, points[0]!];
  let d = `M${at((last[0] + first[0]) / 2, (last[1] + first[1]) / 2)}`;
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length]!;
    d += `Q${at(p[0], p[1])} ${at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)}`;
  });
  return `${d}Z`;
}

/** Points round an oval. */
export const oval = (cx: number, cy: number, rx: number, ry: number, count = 9): Point[] =>
  Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
  });

/** Splits every side of a shape and pushes the middle in or out, `rounds` times. */
export function ragged(shape: readonly Point[], rough: number, rounds: number, r: Random): Point[] {
  let points = [...shape];
  for (let k = 0; k < rounds; k++) {
    points = points.flatMap((a, i) => {
      const b = points[(i + 1) % points.length]!;
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const push = (r() + r() - 1) * rough;
      const t = between(r, 0.35, 0.65);
      return [a, [a[0] + dx * t + dy * push, a[1] + dy * t - dx * push] as Point];
    });
  }
  return points;
}

/** A watercolor wash: `layers` thin coats of one shape. The last coat dries with a darker rim. */
export function wash(
  shape: readonly Point[],
  fill: Tone,
  key: string,
  { layers = 4, opacity = 0.2, rough = 0.3, rim = 0.3, edge = fill } = {},
): Mark[] {
  const r = seeded(key);
  const base = ragged(shape, rough, 1, r);
  return Array.from({ length: layers }, (_, i) => ({
    d: closed(
      ragged(base, rough * 1.5, 1, r).map(([x, y]): Point => [Math.round(x), Math.round(y)]),
    ),
    fill,
    opacity,
    ...(i === layers - 1 && rim ? { edge, edgeWidth: 0.7, edgeOpacity: rim } : {}),
  }));
}

/** Evenly spaced points on a smooth curve through `points`. */
export function along(points: readonly Point[], step: number): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [b, c] = [points[i]!, points[i + 1]!];
    const [a, e] = [points[i - 1] ?? b, points[i + 2] ?? c];
    const parts = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let j = 0; j < parts; j++) {
      const t = j / parts;
      const curve = (k: 0 | 1) =>
        0.5 *
        (2 * b[k] +
          (c[k] - a[k]) * t +
          (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * t * t +
          (3 * b[k] - a[k] - 3 * c[k] + e[k]) * t * t * t);
      out.push([curve(0), curve(1)]);
    }
  }
  out.push(points[points.length - 1]!);
  return out;
}

/** The two sides of a band that follows `points`; `width(t)` with t from 0 to 1. */
export function sides(
  points: readonly Point[],
  width: (t: number) => number,
  step = 9,
): [Point[], Point[]] {
  const spine = along(points, step);
  const left: Point[] = [];
  const right: Point[] = [];
  spine.forEach((p, i) => {
    const a = spine[Math.max(0, i - 1)]!;
    const b = spine[Math.min(spine.length - 1, i + 1)]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const half = width(i / (spine.length - 1)) / 2;
    const [nx, ny] = [(-(b[1] - a[1]) / len) * half, ((b[0] - a[0]) / len) * half];
    left.push([p[0] + nx, p[1] + ny]);
    right.push([p[0] - nx, p[1] - ny]);
  });
  return [left, right];
}

/** A stroke whose width changes along its length: branches, paths, streams. */
export function ribbon(points: readonly Point[], width: (t: number) => number, step = 9): string {
  const [left, right] = sides(points, width, step);
  return closed([...left, ...right.reverse()]);
}

/** A pen line: thin at the ends, uneven in the middle. */
export function pen(points: readonly Point[], width: number, r: Random, step = 8): string {
  return ribbon(
    points,
    (t) => width * (0.3 + 0.7 * Math.sin(Math.PI * t)) * between(r, 0.55, 1.3),
    step,
  );
}

/** A long pen line, lifted off the paper now and then. */
export function sketch(points: readonly Point[], width: number, r: Random, piece = 5): string {
  let d = "";
  for (let i = 0; i < points.length - 1;) {
    const take = Math.max(2, Math.round(piece * between(r, 0.6, 1.5)));
    const part = points.slice(i, i + take + 1);
    if (part.length > 1) d += pen(part, width, r, 99);
    i += take + (r() < 0.3 ? 1 : 0);
  }
  return d;
}

/** One leaf from (x, y), `len` long, pointing along `angle`. */
export function leaf(x: number, y: number, len: number, wide: number, angle: number): string {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const to = (u: number, v: number) => at(u * c - v * s, u * s + v * c);
  return `M${at(x, y)}q${to(len * 0.4, -wide)} ${to(len, 0)}q${to(-len * 0.6, wide)} ${at(-len * c, -len * s)}z`;
}

/** A quick dab of the brush: half a leaf. */
export function dab(x: number, y: number, len: number, wide: number, angle: number): string {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return `M${Math.round(x)} ${Math.round(y)}q${at(len * 0.45 * c + wide * s, len * 0.45 * s - wide * c)} ${at(len * c, len * s)}z`;
}

/** A blade of grass or a reed: a leaf that bends. */
export function blade(x: number, y: number, h: number, lean: number, wide = 1.4): string {
  return `M${at(x, y)}q${at(lean * 0.2, -h * 0.6)} ${at(lean, -h)}q${at(wide - lean * 0.55, h * 0.45)} ${at(wide - lean, h)}z`;
}

export const dot = (x: number, y: number, size: number) =>
  `M${at(x - size, y)}a${n(size)} ${n(size)} 0 1 0 ${n(size * 2)} 0a${n(size)} ${n(size)} 0 1 0 ${n(-size * 2)} 0z`;

/** Quick flat lines: hatching, ripples. */
export const line = (points: readonly Point[]) =>
  points.map((p, i) => `${i ? "L" : "M"}${at(p[0], p[1])}`).join("");

/** `count` results joined into one path. */
export function many(count: number, make: (i: number) => string): string {
  let d = "";
  for (let i = 0; i < count; i++) d += make(i);
  return d;
}
