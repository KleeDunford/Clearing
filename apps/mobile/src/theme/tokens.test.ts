import { dark, light, paperAtNight, type } from "./tokens";
import type { Colors } from "./tokens";

/** Contrast between two solid colours, as WCAG 2 counts it: 1 (the same) to 21 (black on white). */
function contrast(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const v = parseInt(hex.slice(i, i + 2), 16) / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (lighter + 0.05) / (darker + 0.05);
}

const surfaces = [
  "page",
  "card",
  "wash",
  "brandWash",
  "goldWash",
  "clayWash",
  "waterWash",
] as const satisfies readonly (keyof Colors)[];
/** Every `tone` a <T> can have, apart from onBrand. */
const words = [
  "ink",
  "inkSoft",
  "inkQuiet",
  "brand",
  "gold",
  "clay",
  "water",
] as const satisfies readonly (keyof Colors)[];

describe.each([
  ["light", light],
  ["dark", dark],
  ["paper at night", paperAtNight],
])("the %s colours", (_, color) => {
  it.each(words)("%s can be read on every surface", (word) => {
    for (const surface of surfaces)
      expect([surface, contrast(color[word], color[surface]) >= 4.5]).toEqual([surface, true]);
  });

  // `line` is not here: it only tidies the edge of a card, and nothing depends on seeing it.
  it("borders that carry meaning show on every surface", () => {
    for (const surface of surfaces)
      expect([surface, contrast(color.lineStrong, color[surface]) >= 3]).toEqual([surface, true]);
  });

  it("words on a solid colour can be read", () => {
    expect(contrast(color.onMain, color.main)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(color.onBrand, color.brand)).toBeGreaterThanOrEqual(4.5);
  });

  it("the line around what is chosen shows on the page and on its own fill", () => {
    expect(contrast(color.brand, color.brandWash)).toBeGreaterThanOrEqual(3);
    expect(contrast(color.brand, color.page)).toBeGreaterThanOrEqual(3);
  });
});

it("no text is smaller than 16", () => {
  for (const { size, line } of Object.values(type)) {
    expect(size).toBeGreaterThanOrEqual(16);
    expect(line).toBeGreaterThan(size);
  }
});
