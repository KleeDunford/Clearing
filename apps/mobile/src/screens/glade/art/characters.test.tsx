import { render } from "@testing-library/react-native";
import { VISITOR_SCALE, Thing, Visitor, VisitorPortrait } from "./characters";
import type { ThingArtId, VisitorArtId } from "./characters";
import { thingMarks } from "./things";
import { things } from "./things/things";
import { visitorLayers, visitors } from "./visitors";
import type { Mark } from "./visitors/pen";

const visitorIds = Object.keys(visitors) as VisitorArtId[];
const thingIds = Object.keys(things) as ThingArtId[];

/** Paths, and the gradient behind each one that has one. */
const nodes = (marks: Mark[]) =>
  marks.reduce((sum, { fade, soft }) => sum + (fade || soft ? 2 : 1), 0);

/** Every pen position in the ink: only the drawn parts, not the ground shadow. */
const points = (marks: Mark[]) =>
  marks
    .filter((mark) => !mark.soft && !/a/.test(mark.d))
    .flatMap((mark) => mark.d.match(/-?[\d.]+ -?[\d.]+/g) ?? [])
    .map((pair) => pair.split(" ").map(Number) as [number, number]);

test("draws everyone and everything the glade is promised", () => {
  expect(visitorIds).toEqual([
    "robin",
    "hedgehog",
    "rabbit",
    "heron",
    "fox",
    "owl",
    "deer",
    "otter",
    "traveler",
  ]);
  expect(thingIds).toEqual([
    "basket",
    "lantern",
    "stool",
    "stoneDish",
    "windChime",
    "teapot",
    "umbrella",
    "kite",
  ]);
  expect(Object.keys(VISITOR_SCALE)).toEqual(visitorIds);
});

describe.each(visitorIds)("%s", (id) => {
  test.each(["rest", "talk"] as const)("is light, whole and standing on the ground: %s", (pose) => {
    const layers = visitorLayers(id, { pose });
    const marks = layers.flatMap((layer) => layer.marks);
    expect(nodes(marks)).toBeLessThanOrEqual(60);
    expect(layers.filter((layer) => layer.moving).length).toBeLessThanOrEqual(1);
    expect(JSON.stringify(marks)).not.toContain("NaN");

    const drawn = points(marks);
    const xs = drawn.map(([x]) => x);
    const ys = drawn.map(([, y]) => y);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...xs)).toBeLessThanOrEqual(200);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...ys)).toBeGreaterThanOrEqual(183);
    expect(Math.max(...ys)).toBeLessThanOrEqual(192);
  });

  test("changes when it talks and when it is dark", () => {
    const [rest, talk, night] = [{}, { pose: "talk" }, { dim: true }].map((look) =>
      JSON.stringify(visitorLayers(id, look as Parameters<typeof visitorLayers>[1])),
    );
    expect(talk).not.toBe(rest);
    expect(night).not.toBe(rest);
  });
});

test.each(thingIds)("%s is light, whole and standing on the ground", (id) => {
  for (const lit of [false, true]) {
    const marks = thingMarks(id, { lit });
    expect(nodes(marks)).toBeLessThanOrEqual(60);
    const drawn = points(marks).flat();
    expect(Math.min(...drawn)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...drawn)).toBeLessThanOrEqual(120);
  }
});

test("only the lantern lights, and its flame keeps its colour at night", () => {
  for (const id of thingIds) {
    const [on, off] = [true, false].map((lit) => JSON.stringify(thingMarks(id, { lit })));
    expect(on !== off).toBe(id === "lantern");
  }
  const flame = thingMarks("lantern", { lit: true })[1]!.fill;
  expect(thingMarks("lantern", { lit: true, dim: true })[1]!.fill).toBe(flame);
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
