import type { Colour } from "./palette";
import type { Pen, Warp } from "./pen";

/** One visitor, drawn facing left in a 200 by 200 box with its feet on y=184. */
export interface Drawing {
  draw(pen: Pen): void;
  /** How the head and shoulders turn when it talks. */
  talk: Warp;
  /** Middle and half-width of the ground shadow. */
  shadow: readonly [number, number];
  /** For the blink. Each eye: centre, lid size, lid colour. */
  eyes: readonly (readonly [number, number, number, Colour])[];
  /** How the part drawn with `pen.moving` moves: around this point, by this many degrees. */
  sway?: { pivot: readonly [number, number]; degrees: number; slow?: boolean };
  /** For somebody whose story changes how they look: them at one part of it. See `partOf` in core. */
  at?: (part: number) => Drawing;
}
