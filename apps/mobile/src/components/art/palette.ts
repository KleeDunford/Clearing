/** Colours for the drawings: the ink of the text, and the watercolours. */
import type { Tone } from "./drawings";

export interface ArtColors extends Record<Tone, string> {
  ink: string;
  /** How much paint: thin at the top left, where the light is, to full at the bottom right. */
  thin: number;
  full: number;
  /** The darker rim where a wash dries. */
  rim: number;
}

export const artLight: ArtColors = {
  ink: "#2B4637",
  leaf: "#8FAE7C",
  honey: "#E4B95C",
  clay: "#D28D6B",
  sky: "#86B4BC",
  stone: "#B7B19C",
  plum: "#A987AE",
  thin: 0.3,
  full: 0.62,
  rim: 0.35,
};

export const artDark: ArtColors = {
  ink: "#EDE6D2",
  leaf: "#84AD74",
  honey: "#EBB651",
  clay: "#D08A6C",
  sky: "#74AAB5",
  stone: "#8E9A88",
  plum: "#A282AB",
  thin: 0.34,
  full: 0.66,
  rim: 0.35,
};
