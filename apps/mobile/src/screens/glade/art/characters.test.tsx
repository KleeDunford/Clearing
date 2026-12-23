import { render } from "@testing-library/react-native";
import {
  isThing,
  isVisitor,
  STANDS_AT,
  VISITOR_SCALE,
  Thing,
  Visitor,
  VisitorPortrait,
} from "./characters";
import type { ThingArtId, VisitorArtId } from "./characters";
import { PALETTES } from "./scene/palette";
import { thingMarks } from "./things";
import { things } from "./things/things";
import { visitorLayers, visitors } from "./visitors";
import { chalk, day, dusk, paint } from "./visitors/palette";
import type { Colour } from "./visitors/palette";
import type { Mark } from "./visitors/pen";

const visitorIds = Object.keys(visitors) as VisitorArtId[];
const thingIds = Object.keys(things) as ThingArtId[];

/** Paths, and the gradient behind each one that has one. (Stops are never views of their own.) */
const nodes = (marks: Mark[]) =>
  marks.reduce((sum, { fade, soft }) => sum + (fade || soft ? 2 : 1), 0);

/** Checks that nothing is cut off by the edge of the box, and that it stands on the ground. */
function expectToFit(marks: Mark[], side: number) {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const { d, soft } of marks) {
    // Ovals: "M<left> <middle>a<rx> <ry> …". The rest are pairs of points.
    for (const [, left, , rx] of d.matchAll(/M([-\d.]+) ([-\d.]+)a([-\d.]+)/g))
      xs.push(Number(left), Number(left) + 2 * Number(rx));
    if (soft) continue;
    const lines = d.replace(/M[-\d. ]+a[^Z]*Z/g, "");
    for (const [, x, y] of lines.matchAll(/([-\d.]+) ([-\d.]+)/g)) {
      xs.push(Number(x));
      ys.push(Number(y));
    }
  }
  expect(Math.min(...xs, ...ys)).toBeGreaterThanOrEqual(0);
  expect(Math.max(...xs, ...ys)).toBeLessThanOrEqual(side);
  expect(Math.abs(Math.max(...ys) / side - STANDS_AT)).toBeLessThan(0.03);
}

test("draws everyone and everything the glade is promised", () => {
  expect(visitorIds.join()).toBe("robin,hedgehog,rabbit,heron,fox,owl,deer,otter,traveler");
  expect(thingIds.join()).toBe("basket,lantern,stool,stoneDish,windChime,teapot,umbrella,kite");
  expect(Object.keys(VISITOR_SCALE)).toEqual(visitorIds);
});

test("knows an id it cannot draw", () => {
  expect([isVisitor("owl"), isThing("kite")]).toEqual([true, true]);
  for (const id of ["", "badger", "toString", "__proto__"])
    expect([isVisitor(id), isThing(id)]).toEqual([false, false]);
});

describe.each(visitorIds)("%s", (id) => {
  test.each(["rest", "talk"] as const)("is light, whole and standing on the ground: %s", (pose) => {
    for (const weight of [0.85, 1.4]) {
      const layers = visitorLayers(id, { pose, weight });
      const marks = layers.flatMap((layer) => layer.marks);
      expect(nodes(marks)).toBeLessThanOrEqual(60);
      expect(layers.filter((layer) => layer.moving).length).toBeLessThanOrEqual(1);
      expect(JSON.stringify(marks)).not.toMatch(/NaN|null/);
      expectToFit(marks, 200);
    }
  });

  test("changes when it talks and when it is dark", () => {
    const rest = JSON.stringify(visitorLayers(id));
    expect(JSON.stringify(visitorLayers(id, { pose: "talk" }))).not.toBe(rest);
    expect(JSON.stringify(visitorLayers(id, { light: "dusk" }))).not.toBe(rest);
  });
});

test.each(thingIds)("%s is light, whole and standing on the ground", (id) => {
  for (const lit of [false, true]) {
    const marks = thingMarks(id, { lit });
    expect(nodes(marks)).toBeLessThanOrEqual(60);
    expectToFit(marks, 120);
  }
  // On a dark page the line is light, or its handle would be lost.
  const onDark = JSON.stringify(thingMarks(id, { onDark: true }));
  expect(onDark).toContain(chalk("ink"));
  expect(onDark).not.toContain(day("ink"));
  const [on, off] = [true, false].map((lit) => JSON.stringify(thingMarks(id, { lit })));
  expect(on !== off).toBe(id === "lantern");
});

test("bluebells are blue, at any hour", () => {
  for (const { bluebell, bluebellShade } of Object.values(PALETTES))
    for (const hex of [bluebell, bluebellShade]) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
      expect(b).toBeGreaterThan(g! + 40);
      expect(g).toBeGreaterThan(r! + 10);
    }
});

test("nothing glows at night but the lantern, and shadows stay darker than what they fall on", () => {
  const light = (hex: string) =>
    [1, 3, 5].reduce((sum, i) => sum + parseInt(hex.slice(i, i + 2), 16), 0);
  for (const colour of Object.keys(paint) as Colour[]) {
    if (["flame", "ember", "glow"].includes(colour)) expect(dusk(colour)).toBe(day(colour));
    else expect(light(dusk(colour))).toBeLessThanOrEqual(light(day(colour)));
  }
  for (const colour of ["ink", "page"] as const)
    expect(light(dusk("ground"))).toBeLessThan(light(dusk(colour)));
});

test("renders still and moving, and stays silent for screen readers", async () => {
  for (const calm of [true, false]) {
    const view = await render(<Visitor id="rabbit" size={120} calm={calm} facing="right" />);
    expect(view.root).toBeTruthy();
    expect(view.queryAllByRole("image")).toHaveLength(0);
    await view.unmount();
  }
  await render(<VisitorPortrait id="owl" size={96} />);
  await render(<Thing id="lantern" size={64} lit dim />);
});
