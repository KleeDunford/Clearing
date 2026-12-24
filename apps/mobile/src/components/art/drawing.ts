/** What a drawing is made of. How to read a path: ink.ts. The house rules: drawings.ts. */

/** The side of the sheet every drawing is written on. */
export const SHEET = 120;

/**
 * Plum is for the heather, and rust, bark and chalk are for the animals and what they stand on.
 * Chalk is the white of a belly: hardly there on paper, and what makes it white in the dark.
 */
export type Tone = "leaf" | "honey" | "clay" | "sky" | "stone" | "plum" | "rust" | "bark" | "chalk";

export interface Drawing {
  /** Colour, laid down first. */
  wash: readonly (readonly [tone: Tone, path: string, strength?: number])[];
  line: string;
  fine: string;
  /** Single hairs and feathers, for when it is large enough to look at closely. */
  close?: string;
  /** Closed shapes filled with ink: the dark of an eye, a nose. */
  dark?: string;
  /** What shines in them. */
  light?: string;
}
