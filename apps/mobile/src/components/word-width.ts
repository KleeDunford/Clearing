import { PixelRatio } from "react-native";
import { font, type } from "@/theme";
import type { TypeRole } from "@/theme";

/*
 * How wide words are, before anything is drawn. A phone can't say it in time, and a word that is
 * wider than its place is broken in the middle. So this knows the letters of our own fonts: how wide
 * each is at a size of 100, measured in a browser and rounded up.
 */
// prettier-ignore
const TABLES: Record<string, Record<number, string>> = {
  [font.sans]: {
    23: "ijl", 25: "'", 26: "I", 27: "’,", 29: ".:!", 30: "()", 31: ";", 34: "r", 38: "1", 39: "tJ",
    40: "f", 42: "“”", 43: "/", 45: "z", 49: "x", 50: "?-", 51: "s", 52: "vT", 54: "yL", 55: "k7",
    58: "ahnu", 59: "FZ", 60: "cX269", 61: "3+", 62: "eE5", 63: "Y48", 65: "PRS$", 66: "oAKV",
    67: "bdgpq", 70: "BU", 74: "HN0&", 75: "D", 79: "C", 80: "w", 83: "G", 84: "M", 88: "OQ",
    91: "m", 99: "W",
  },
  [font.sansBold]: {
    26: "ijl", 28: "I", 32: "'", 36: "’,", 38: "r.:!()", 40: "J;", 41: "f1", 42: "t", 49: "z",
    51: "/", 52: "s", 55: "LT", 56: "x7“”", 57: "v", 58: "akZ", 59: "yF?", 60: "hnuE2-", 61: "c69",
    62: "e35", 64: "8", 65: "PS$", 66: "goY4+", 67: "RX", 68: "bdpqK", 70: "BV", 71: "0", 72: "AU",
    74: "DH", 75: "N", 78: "C", 80: "&", 81: "G", 88: "OQ", 89: "w", 90: "M", 93: "m", 102: "W",
  },
  [font.serif]: {
    21: "'", 24: ".", 25: "’,", 27: "j:", 28: "l;!", 30: "i()", 36: "tI-", 37: "f", 40: "s",
    41: "/", 42: "r", 44: "“”", 45: "cz", 46: "J", 47: "?", 48: "ae", 51: "g", 52: "x+", 54: "ovy",
    56: "bkqu", 57: "dS", 58: "hp", 59: "n0123456789$", 61: "F", 62: "L", 63: "P", 65: "Z", 66: "E",
    67: "B", 68: "R", 69: "T", 71: "CVY", 73: "&", 74: "AX", 75: "K", 76: "G", 77: "w", 78: "DNU",
    79: "OQ", 82: "H", 85: "m", 100: "MW",
  },
};
const WIDTHS = new Map(
  Object.entries(TABLES).map(([family, table]) => [
    family,
    new Map(Object.entries(table).flatMap(([n, all]) => [...all].map((c) => [c, Number(n)]))),
  ]),
);
/** The space of a <T>, which is wider than the font's own. */
const SPACE = 24;
/** A letter we have no width for: with an accent, or of another alphabet. */
const OTHER = 75;
/** What a <T> has between any two letters, in px. */
const APART = 0.2;

/** How wide this is on one line, in px, at the usual size of text. A little more rather than less. */
export function widthOf(words: string, as: TypeRole): number {
  const { family, size } = type[as];
  // The italic is the only other font, and narrower than this one.
  const widths = WIDTHS.get(family) ?? WIDTHS.get(font.serif)!;
  const each = [...words].map((c) => (c === " " ? SPACE : (widths.get(c) ?? OTHER)));
  return each.reduce((sum, n) => sum + (n * size) / 100 + APART, 0);
}

/** The widest word of it: what it needs to stay whole. */
export const widestWord = (words: string, as: TypeRole): number =>
  Math.max(0, ...words.split(/\s+/).map((word) => widthOf(word, as)));

/** No place for text is narrower than this, in px, on the smallest phone. A button can be half of it. */
const NARROWEST = { text: 110, button: 80 };
/** As far as a phone's own setting can make a <T> larger. */
const MOST = 1.6;

/**
 * Whether two words are sure to have room beside each other: in `room` px, or wherever they stand.
 * `scale` is what they are drawn at.
 */
export const fitsIn =
  (as: TypeRole, scale: number, room = NARROWEST[as === "button" ? "button" : "text"]) =>
  (words: string) =>
    widthOf(words, as) * scale * Math.min(PixelRatio.getFontScale(), MOST) <= room;
