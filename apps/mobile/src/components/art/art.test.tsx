import { render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import type { SpotName } from "@clearing/content";
import { packets } from "@/screens/glade/art/packets";
import { partDrawings } from "@/screens/glade/art/parts";
import { lanternLit, thingDrawings } from "@/screens/glade/art/things/drawings";
import { portraitOf, portraits } from "@/screens/glade/art/visitors/portraits";
import type { Drawing } from "./drawing";
import { drawings, SHEET } from "./drawings";
import { blot, brush, hairs, mirror, pen } from "./ink";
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

  it("comes back to where a wash began, so that no step shows there", () => {
    const edge = numbers(brush("M20 20R60 10 100 20 110 60 100 100 60 110 20 100 10 60 20 20Z", 4));
    const [x, y] = edge;
    const [lastX, lastY] = edge.slice(-2);
    expect(Math.hypot(lastX! - x!, lastY! - y!)).toBeLessThan(2.5);
  });

  it("lays hairs along a line, the same ones every time", () => {
    const coat = hairs("M10 60R60 50 110 60", 6);
    expect(coat).toBe(hairs("M10 60R60 50 110 60", 6));
    expect(coat.match(/M/g)!.length).toBeGreaterThan(12);
  });

  it("mirrors across the sheet, and back again", () => {
    expect(mirror("M10 20L30 40R50 60 70 80")).toBe("M110 20L90 40R70 60 50 80");
    expect(mirror(mirror("M10 20L30 40Z"))).toBe("M10 20L30 40Z");
  });
});

const named = (kind: string, drawings: Record<string, Drawing>) =>
  Object.fromEntries(Object.entries(drawings).map(([name, one]) => [`${kind} ${name}`, one]));

/** Those with a place of their own may use more colours than a margin drawing. */
const larger = {
  ...named("portrait of the", portraits),
  ...Object.fromEntries(
    (["deer", "hedgehog"] as const).flatMap((id) =>
      Array.from({ length: 9 }, (_, part) => [`${id} at part ${part + 1}`, portraitOf(id, part)]),
    ),
  ),
  ...named("thing", { ...thingDrawings, lanternLit }),
  ...named("part", partDrawings),
};
const margin = {
  ...drawings,
  ...named("weather", weather),
  ...named("packet of", packets),
  mark,
  markSmall,
  markTiny,
};

describe.each(Object.entries({ ...margin, ...larger }))("the %s drawing", (name, drawing) => {
  it("fits on its sheet", () => {
    const { wash, line, fine, close = "", dark = "", light = "" } = drawing;
    const inked = [pen(line, 2), pen(fine, 1.4), pen(close, 1), blot(dark), blot(light)];
    for (const d of [...inked, ...wash.map(([, path]) => brush(path, 4))].filter(Boolean)) {
      expect(d).not.toMatch(/NaN|Infinity/);
      expect(Math.min(...numbers(d))).toBeGreaterThan(-1);
      expect(Math.max(...numbers(d))).toBeLessThan(SHEET + 1);
    }
  });

  it("keeps to a few colours: one or two for a margin drawing", () => {
    const colours = new Set(drawing.wash.map(([tone]) => tone)).size;
    expect(colours).toBeGreaterThan(0);
    expect(colours).toBeLessThanOrEqual(name in larger ? 6 : 2);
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
