import { render } from "@testing-library/react-native";
import { drawings, SHEET } from "./drawings";
import { brush, mirror, pen } from "./ink";
import { Mark, Spot } from "./index";
import type { SpotName } from "@clearing/content";

const numbers = (d: string) => (d.match(/-?\d*\.?\d+/g) ?? []).map(Number);

describe("ink", () => {
  it("draws the same path the same way every time", () => {
    expect(pen("M10 10R50 20 90 10", 2, 3)).toBe(pen("M10 10R50 20 90 10", 2, 3));
    expect(pen("M10 10R50 20 90 10", 2, 3)).not.toBe(pen("M10 10R50 20 90 10", 2, 4));
  });

  it("stays close to the line it was given", () => {
    const points = numbers(pen("M20 60L100 60", 2));
    for (let i = 0; i < points.length; i += 2) {
      expect(points[i]!).toBeGreaterThan(18);
      expect(points[i]!).toBeLessThan(102);
      expect(Math.abs(points[i + 1]! - 60)).toBeLessThan(2.5);
    }
  });

  it("mirrors across the sheet, and back again", () => {
    expect(mirror("M10 20L30 40R50 60 70 80")).toBe("M110 20L90 40R70 60 50 80");
    expect(mirror(mirror("M10 20L30 40Z"))).toBe("M10 20L30 40Z");
  });
});

describe.each(Object.keys(drawings) as SpotName[])("the %s drawing", (name) => {
  const { wash, line, fine } = drawings[name];

  it("fits on its sheet", () => {
    for (const d of [pen(line, 2), pen(fine, 1.4), ...wash.map(([, path]) => brush(path, 4))]) {
      expect(d).not.toMatch(/NaN|Infinity/);
      expect(Math.min(...numbers(d))).toBeGreaterThan(-1);
      expect(Math.max(...numbers(d))).toBeLessThan(SHEET + 1);
    }
  });

  it("uses one or two colours, as the house rules say", () => {
    expect([1, 2]).toContain(new Set(wash.map(([tone]) => tone)).size);
  });
});

it("hides drawings from screen readers", async () => {
  const { toJSON } = await render(
    <>
      <Spot name="kettle" size={72} />
      <Mark size={24} color="#000000" />
    </>,
  );
  const tree = JSON.stringify(toJSON());
  expect(tree.match(/"importantForAccessibility":"no-hide-descendants"/g)).toHaveLength(2);
});
