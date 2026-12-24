/**
 * Turns a drawing into the shapes to put on the page: washes first, then ink. No React here, so a
 * plain script can draw the same thing the app does.
 */
import { SHEET } from "./drawing";
import type { Drawing, Tone } from "./drawing";
import { blot, bounds, brush, pen } from "./ink";

/** How wide the pen line is, in points, on a drawing this many points across. */
const line = (size: number) => 1.35 + (size - 72) * 0.006;
/** Small drawings get a slightly heavier line for their size, as a finer nib would vanish. */
const nib = (size: number) => (line(size) * SHEET) / size;

/** From this many points up there is room for single hairs and feathers. */
const CLOSE = 100;

/** How much of the sheet shows. */
export type Trim = boolean | "square";
export interface Strokes {
  washes: { tone: Tone; strength: number; under: string; over: string }[];
  /** Filled with the darkest ink: an eye, a nose. */
  dark: string;
  /** The light in an eye. */
  light: string;
  ink: string;
  /** Left, top, width and height of the part of the sheet that shows. */
  box: readonly [number, number, number, number];
}
const WHOLE = [0, 0, SHEET, SHEET] as const;
const drawn = new WeakMap<Drawing, Map<string, Strokes>>();

export function draw(drawing: Drawing, size: number, trim: Trim): Strokes {
  const done = drawn.get(drawing) ?? new Map<string, Strokes>();
  drawn.set(drawing, done);
  const key = `${size}${trim}`;
  const before = done.get(key);
  if (before) return before;
  const { wash, line, fine, close = "", dark = "", light = "" } = drawing;
  const washes = wash.map(([tone, path, strength = 1], i) => ({
    tone,
    strength,
    // Two passes of the brush that don't quite agree.
    under: brush(path, 2.2, i + 1),
    over: brush(path, 4, i + 21),
  }));
  const inked = (width: number) =>
    pen(line, width, 3) +
    pen(fine, width * 0.7, 8) +
    pen(dark, width * 0.7, 5) +
    (size < CLOSE ? "" : pen(close, width * 0.55, 13));
  let ink = inked(nib(size));
  let box: Strokes["box"] = WHOLE;
  if (trim) {
    box = bounds(ink + washes.map((w) => w.under + w.over).join(""));
    if (trim === "square") {
      const [x, y, w, h] = box;
      const side = Math.max(w, h);
      box = [x - (side - w) / 2, y - (side - h) / 2, side, side];
    }
    // It comes out larger without its air, so the pen is chosen again.
    ink = inked(nib((size * SHEET) / box[3]));
  }
  const strokes = { washes, dark: blot(dark), light: blot(light), ink, box };
  done.set(key, strokes);
  return strokes;
}
