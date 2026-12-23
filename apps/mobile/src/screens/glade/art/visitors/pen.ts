/**
 * The pen and the brush every character is drawn with.
 *
 * A drawing is written as lines of points ("x,y x,y …") and turned into plain filled paths here:
 * smooth curves for washes, and ribbons that swell and thin like a dip pen for ink. Consecutive ink
 * lines join into one path, so a whole animal stays under 60 SVG nodes.
 *
 * In a line: `x,y!` is a sharp corner, and `/` lifts the pen until the next point.
 * Draw outlines clockwise: the pen then presses harder on the side away from the light.
 */
import type { Colour, Tone } from "./palette";

export interface Mark {
  d: string;
  fill: string;
  opacity?: number;
  /** True for a wash: pigment gathers along its edge. */
  wash?: boolean;
  /** Where a wash runs from full strength to almost nothing: x1, y1, x2, y2. */
  fade?: readonly [number, number, number, number];
  /** Strongest in the middle, gone at the edge. */
  soft?: boolean;
}

/** Marks that stay still, or the one part of a character that moves by itself. */
export interface Layer {
  marks: Mark[];
  moving: boolean;
}

/** Moves points before they are drawn: how a pose turns a head without cutting it off. */
export type Warp = (x: number, y: number) => readonly [number, number];

interface Point {
  x: number;
  y: number;
  corner: boolean;
  /** The pen is up between this point and the next. */
  lift: boolean;
}
type Bezier = readonly [Point, readonly [number, number], readonly [number, number], Point];

export interface Fur {
  /** Length of each hair. */
  length: number;
  /** Degrees between the line and the hair: 0 lies along it, 90 stands straight out. */
  lean?: number;
  /** Distance between hairs. */
  gap?: number;
  width?: number;
  /** How far roots scatter to either side of the line, so a coat does not look like stitching. */
  spread?: number;
}

export interface Pen {
  /** Opaque paper under a shape, so the scene does not show through the washes. */
  paper(line: string): void;
  /** One translucent layer of colour. `fade` ("x,y x,y") is where it runs out into clear water. */
  wash(line: string, colour: Colour, strength?: number, fade?: string): void;
  /** Dry-brush streaks: soft hairs of colour in one layer. */
  brush(line: string, hair: Fur, colour: Colour, strength?: number): void;
  ink(line: string, width?: number, colour?: Colour): void;
  /** Closed ink outline. */
  outline(line: string, width?: number, colour?: Colour): void;
  fur(line: string, hair: Fur, colour?: Colour): void;
  /** A patch with no edge: a ground shadow, or the light around a flame. */
  haze(x: number, y: number, rx: number, ry: number, colour: Colour, strength: number): void;
  /** A solid spot, such as an eye. */
  spot(x: number, y: number, rx: number, ry?: number, colour?: Colour, strength?: number): void;
  /** Draws the part that moves by itself: an ear, a tail. */
  moving(draw: () => void): void;
  layers: Layer[];
}

const still: Warp = (x, y) => [x, y];

/**
 * Turns everything beyond `pivot` in the direction `towards` by `degrees`. The turn fades in over
 * `soft` units, so a neck bends instead of snapping. `shift` slides the turned part as well.
 */
export function bend(
  pivot: readonly [number, number],
  towards: readonly [number, number],
  degrees: number,
  soft: number,
  shift: readonly [number, number] = [0, 0],
): Warp {
  const reach = Math.hypot(...towards);
  const angle = (degrees * Math.PI) / 180;
  return (x, y) => {
    const dx = x - pivot[0];
    const dy = y - pivot[1];
    const along = (dx * towards[0] + dy * towards[1]) / reach / soft;
    const t = Math.min(1, Math.max(0, along));
    const amount = t * t * (3 - 2 * t);
    const c = Math.cos(angle * amount);
    const s = Math.sin(angle * amount);
    return [
      pivot[0] + dx * c - dy * s + shift[0] * amount,
      pivot[1] + dx * s + dy * c + shift[1] * amount,
    ];
  };
}

function parse(line: string, warp: Warp): Point[] {
  const points: Point[] = [];
  for (const token of line.trim().split(/\s+/)) {
    const last = points[points.length - 1];
    if (token === "/") {
      if (last) last.lift = true;
      continue;
    }
    const [x = 0, y = 0] = token.replace("!", "").split(",").map(Number);
    const [wx, wy] = warp(x, y);
    points.push({ x: wx, y: wy, corner: token.endsWith("!"), lift: false });
  }
  return points;
}

/** A smooth curve through the points. Handles are a share of each gap, so it never overshoots. */
function curve(points: Point[], closed: boolean): Bezier[] {
  const n = points.length;
  const at = (i: number) => points[(i + n) % n]!;
  const tangent = (i: number): readonly [number, number] | null => {
    if (at(i).corner || (!closed && (i === 0 || i === n - 1))) return null;
    const dx = at(i + 1).x - at(i - 1).x;
    const dy = at(i + 1).y - at(i - 1).y;
    const length = Math.hypot(dx, dy) || 1;
    return [dx / length, dy / length];
  };
  const pieces: Bezier[] = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i);
    const b = at(i + 1);
    const reach = Math.hypot(b.x - a.x, b.y - a.y) * 0.36;
    const toward: [number, number] = [(b.x - a.x) * 0.36, (b.y - a.y) * 0.36];
    const out = tangent(i);
    const into = tangent((i + 1) % n);
    pieces.push([
      a,
      out ? [a.x + out[0] * reach, a.y + out[1] * reach] : [a.x + toward[0], a.y + toward[1]],
      into ? [b.x - into[0] * reach, b.y - into[1] * reach] : [b.x - toward[0], b.y - toward[1]],
      b,
    ]);
  }
  return pieces;
}

const r = (n: number) => String(Math.round(n * 10) / 10);

function shape(line: string, warp: Warp): string {
  const pieces = curve(parse(line, warp), true);
  const start = pieces[0]![0];
  return (
    `M${r(start.x)} ${r(start.y)}` +
    pieces
      .map(([, c, d, b]) => `C${r(c[0])} ${r(c[1])} ${r(d[0])} ${r(d[1])} ${r(b.x)} ${r(b.y)}`)
      .join("") +
    "Z"
  );
}

const oval = (x: number, y: number, rx: number, ry: number) =>
  `M${r(x - rx)} ${r(y)}a${r(rx)} ${r(ry)} 0 1 0 ${r(2 * rx)} 0a${r(rx)} ${r(ry)} 0 1 0 ${r(-2 * rx)} 0Z`;

interface Step {
  x: number;
  y: number;
  /** Direction of travel. */
  dx: number;
  dy: number;
}

/** Walks the line, one run of steps for each stretch the pen is down. */
function walk(line: string, warp: Warp, closed: boolean, stride: number): Step[][] {
  const runs: Step[][] = [[]];
  for (const [a, c, d, b] of curve(parse(line, warp), closed)) {
    if (a.lift) {
      runs.push([]);
      continue;
    }
    const steps = Math.max(3, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / stride));
    const run = runs[runs.length - 1]!;
    for (let i = run.length ? 1 : 0; i <= steps; i++) {
      const t = i / steps;
      const u = 1 - t;
      const x = u * u * u * a.x + 3 * u * u * t * c[0] + 3 * u * t * t * d[0] + t * t * t * b.x;
      const y = u * u * u * a.y + 3 * u * u * t * c[1] + 3 * u * t * t * d[1] + t * t * t * b.y;
      const vx = u * u * (c[0] - a.x) + 2 * u * t * (d[0] - c[0]) + t * t * (b.x - d[0]);
      const vy = u * u * (c[1] - a.y) + 2 * u * t * (d[1] - c[1]) + t * t * (b.y - d[1]);
      const v = Math.hypot(vx, vy) || 1;
      run.push({ x, y, dx: vx / v, dy: vy / v });
    }
  }
  return runs.filter((run) => run.length > 1);
}

/** The outline of one pen stroke: thin at both ends, heavier in shadow, never quite even. */
function stroke(run: Step[], width: number): string {
  const lengths = [0];
  for (let i = 1; i < run.length; i++)
    lengths.push(
      lengths[i - 1]! + Math.hypot(run[i]!.x - run[i - 1]!.x, run[i]!.y - run[i - 1]!.y),
    );
  const total = lengths[lengths.length - 1]!;
  const taper = Math.min(12, total * 0.4);
  const seed = run[0]!.x * 1.7 + run[0]!.y * 2.3;
  const shake = Math.min(0.14, 0.2 / width);
  const near: string[] = [];
  const far: string[] = [];
  run.forEach((p, i) => {
    const s = lengths[i]!;
    const end = Math.min(1, Math.min(s, total - s) / taper);
    const waver = 1 + shake * (1.5 * Math.sin(s * 0.19 + seed) + Math.sin(s * 0.47 + seed * 2));
    const shade = 1 + 0.5 * (p.dy * 0.45 - p.dx * 0.85);
    const half = (width / 2) * (0.25 + 0.75 * Math.sqrt(end)) * waver * shade;
    near.push(`${r(p.x + p.dy * half)} ${r(p.y - p.dx * half)}`);
    far.push(`${r(p.x - p.dy * half)} ${r(p.y + p.dx * half)}`);
  });
  return `M${near.join("L")}L${far.reverse().join("L")}Z`;
}

/** Short hairs along a line, each one a flick: thick at the root, gone at the tip. */
function hairs(
  line: string,
  warp: Warp,
  { length, lean = 25, gap = 5, width = 1, spread = 0 }: Fur,
): string {
  const angle = (-lean * Math.PI) / 180;
  let d = "";
  for (const run of walk(line, warp, false, 1)) {
    let next = 0;
    let gone = 0;
    run.forEach((p, i) => {
      const before = run[i - 1];
      if (before) gone += Math.hypot(p.x - before.x, p.y - before.y);
      if (gone < next) return;
      const chance = Math.sin(p.x * 12.99 + p.y * 78.23) * 43758.5;
      const vary = chance - Math.floor(chance);
      next += gap * (0.6 + 0.8 * vary);
      const turn = angle + (vary - 0.5) * 0.45;
      const hx = p.dx * Math.cos(turn) - p.dy * Math.sin(turn);
      const hy = p.dx * Math.sin(turn) + p.dy * Math.cos(turn);
      const l = length * (0.7 + 0.6 * vary);
      const w = width / 2;
      const aside = (((vary * 7) % 1) - 0.5) * 2 * spread;
      const [x, y] = [p.x - p.dy * aside, p.y + p.dx * aside];
      // Bow each hair a little, back towards the line.
      const [mx, my] = [x + (hx * l) / 2 - hy * l * 0.08, y + (hy * l) / 2 + hx * l * 0.08];
      d +=
        `M${r(x + hy * w)} ${r(y - hx * w)}Q${r(mx + hy * w)} ${r(my - hx * w)} ${r(x + hx * l)} ${r(y + hy * l)}` +
        `Q${r(mx - hy * w)} ${r(my + hx * w)} ${r(x - hy * w)} ${r(y + hx * w)}Z`;
    });
  }
  return d;
}

export function pen(tone: Tone, weight = 1, warp: Warp = still): Pen {
  const layers: Layer[] = [{ marks: [], moving: false }];
  const push = (mark: Mark) => layers[layers.length - 1]!.marks.push(mark);
  /** A brush never lands exactly on the ink. Paper follows it, or bare edges would show. */
  const wet: Warp = (x, y) => {
    const [wx, wy] = warp(x, y);
    return [wx + Math.sin(y * 0.9 + x * 0.3), wy + Math.sin(x * 0.8 - y * 0.4)];
  };
  const add = (d: string, fill: string) => {
    const last = layers[layers.length - 1]!.marks.at(-1);
    if (last && last.fill === fill && last.opacity === undefined) last.d += d;
    else push({ d, fill });
  };
  const draw = (line: string, closed: boolean, width: number, colour: Colour) => {
    for (const run of walk(line, warp, closed, 2.5)) add(stroke(run, width * weight), tone(colour));
  };
  return {
    layers,
    moving: (part) => {
      layers.push({ marks: [], moving: true });
      part();
      layers.push({ marks: [], moving: false });
    },
    paper: (line) => push({ d: shape(line, wet), fill: tone("paper") }),
    wash: (line, colour, strength = 0.75, fade) => {
      const [from, to] = fade ? parse(fade, warp) : [];
      push({
        d: shape(line, wet),
        fill: tone(colour),
        opacity: strength,
        wash: true,
        ...(from && to && { fade: [from.x, from.y, to.x, to.y] as const }),
      });
    },
    brush: (line, hair, colour, strength = 0.5) =>
      push({ d: hairs(line, warp, hair), fill: tone(colour), opacity: strength }),
    ink: (line, width = 1.2, colour = "ink") => draw(line, false, width, colour),
    outline: (line, width = 1.2, colour = "ink") => draw(line, true, width, colour),
    fur: (line, hair, colour = "ink") =>
      add(hairs(line, warp, { ...hair, width: (hair.width ?? 1) * weight }), tone(colour)),
    haze: (x, y, rx, ry, colour, strength) =>
      push({ d: oval(x, y, rx, ry), fill: tone(colour), opacity: strength, soft: true }),
    spot: (x, y, rx, ry = rx, colour = "ink", strength) => {
      const d = oval(...warp(x, y), rx, ry);
      if (strength === undefined) add(d, tone(colour));
      else push({ d, fill: tone(colour), opacity: strength });
    },
  };
}
