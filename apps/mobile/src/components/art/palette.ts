/** Colours for the drawings: the ink of the text, and the watercolours. */
import type { Tone } from "./drawing";

export interface ArtColors extends Record<Tone, string> {
  ink: string;
  /** The darkest there is, for an eye: darker than the page in the dark as well. */
  dark: string;
  /** The light in it. */
  light: string;
  /** How much paint: thin at the top left, where the light is, to full at the bottom right. */
  thin: number;
  full: number;
  /** The darker rim where a wash dries. */
  rim: number;
}

export const artLight: ArtColors = {
  ink: "#2B4637",
  dark: "#22362B",
  light: "#FFFDF5",
  leaf: "#8FAE7C",
  honey: "#E4B95C",
  clay: "#D28D6B",
  sky: "#86B4BC",
  stone: "#B7B19C",
  plum: "#A987AE",
  rust: "#D97638",
  bark: "#A17C57",
  chalk: "#FFFDF6",
  thin: 0.3,
  full: 0.62,
  rim: 0.35,
};

export const artDark: ArtColors = {
  ink: "#EDE6D2",
  dark: "#0C1E1A",
  light: "#FFFDF5",
  leaf: "#84AD74",
  honey: "#EBB651",
  clay: "#D08A6C",
  sky: "#74AAB5",
  stone: "#8E9A88",
  plum: "#A282AB",
  rust: "#D9763B",
  bark: "#A98560",
  chalk: "#E4DBC2",
  thin: 0.34,
  full: 0.66,
  rim: 0.35,
};
