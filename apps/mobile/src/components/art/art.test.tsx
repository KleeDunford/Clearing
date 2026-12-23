import { render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import type { SpotName } from "@clearing/content";
import { packets } from "@/screens/glade/art/packets";
import { drawings, SHEET } from "./drawings";
import { brush, mirror, pen } from "./ink";
import { mark, markSmall, markTiny } from "./mark-shapes";
import { Mark, Paper, Plate, Spot, Weather } from "./index";
import { weather } from "./weather";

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

const everything = Object.entries({
  ...drawings,
  ...Object.fromEntries(Object.entries(weather).map(([day, one]) => [`weather ${day}`, one])),
  ...Object.fromEntries(Object.entries(packets).map(([kind, one]) => [`packet of ${kind}`, one])),
  mark,
  markSmall,
  markTiny,
});

describe.each(everything)("the %s drawing", (_, { wash, line, fine }) => {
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

it("gives the three piles the same card and as much paint, so that none looks better", () => {
  const signs = (["keep", "letGo", "maybe"] as const).map((name) => drawings[name]);
  const card = /^(M[^M]+M[^M]+)/;
  expect(new Set(signs.map(({ line }) => card.exec(line)![0])).size).toBe(1);
  for (const { wash } of signs) expect(wash).toHaveLength(1);
});

it("has one meaning for each drawing: no two names share one", () => {
  const lines = (Object.keys(drawings) as SpotName[]).map((name) => drawings[name].line);
  expect(new Set(lines).size).toBe(lines.length);
});

it("hides drawings from screen readers", async () => {
  const { toJSON } = await render(
    <>
      <Spot name="kettle" size={72} />
      <Mark size={24} color="#000000" />
      <Plate name="chairs" />
      <Weather day={3} size={32} />
    </>,
  );
  const tree = JSON.stringify(toJSON());
  expect(tree.match(/"importantForAccessibility":"no-hide-descendants"/g)).toHaveLength(4);
});

it("reads out what is written on a paper label", async () => {
  await render(
    <Paper>
      <Text>From beside the bed</Text>
    </Paper>,
  );
  expect(screen.getByText("From beside the bed")).toBeTruthy();
});
