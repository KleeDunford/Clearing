import { render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import {
  boxAt,
  fit,
  FLOWER_PATCHES,
  placesFor,
  SAFE,
  SPOTS,
  THING_SIZE,
  toScreen,
  VISITOR_PLACES,
  VISITOR_SIZE,
} from "./anchors";
import { flowers } from "./flowers";
import { GladeScene, type GladeSceneProps } from "./glade-scene";
import { AIR, BEAMS, EDGES, GROUND_LIGHT, LAMP, SKY } from "./light";
import { PALETTES } from "./palette";
import { picture } from "./picture";

const PARTS = ["pond", "stream", "orchard", "hilltop"];
const EVERYTHING = ["glade", ...PARTS];
const all = (areas: string[], full = true, wide = true) => {
  const p = picture(areas, full, wide);
  return [...p.far, ...p.ground, ...p.near, ...p.front];
};
const BEDS = ["bluebells", "primroses", "poppies", "heather", "bluebells", "heather"].map(
  (kind, patch) => ({ kind, patch }),
);

describe("the picture", () => {
  it("is the same every time it is drawn", () => {
    expect(all(EVERYTHING)).toEqual(all(EVERYTHING));
  });

  it("changes when a part opens, and when the spring fills", () => {
    const closed = JSON.stringify(all(["glade"]));
    for (const part of PARTS) expect(JSON.stringify(all(["glade", part]))).not.toBe(closed);
    expect(JSON.stringify(all(["glade"], false))).not.toBe(closed);
  });

  it("never draws a broken path", () => {
    for (const marks of [all(["glade"]), all(EVERYTHING, false), flowers(BEDS)])
      for (const { d } of marks) expect(d).not.toMatch(/NaN|undefined|Infinity|e-/);
  });

  it("stays light enough for an older phone", () => {
    for (const phase of ["dawn", "day", "dusk", "night"] as const) {
      const light = [SKY, AIR, GROUND_LIGHT, BEAMS, LAMP, EDGES].flatMap((l) => l[phase]);
      for (const areas of [["glade"], EVERYTHING])
        for (const wide of [false, true]) {
          const marks = [...all(areas, true, wide), ...light, ...flowers(BEDS)];
          // A fade is a gradient and its stops as well as the path.
          const nodes = marks.reduce(
            (n, m) => n + (typeof m.fill === "object" ? 2 + m.fill.stops.length : 1),
            0,
          );
          expect(nodes).toBeLessThan(420);
          const letters = marks.reduce((n, m) => n + m.d.length, 0);
          expect(letters).toBeLessThan(wide ? 1_000_000 : 750_000);
        }
    }
  });

  it("has every paint in every phase", () => {
    const names = Object.keys(PALETTES.day).sort();
    for (const palette of Object.values(PALETTES)) {
      expect(Object.keys(palette).sort()).toEqual(names);
      for (const color of Object.values(palette)) expect(color).toMatch(/^#[0-9A-F]{6}$/);
    }
  });

  it("wraps a patch it does not have, and leaves out what a damaged backup might hold", () => {
    const poppies = (patch: number) => flowers([{ kind: "poppies", patch }]);
    expect(poppies(FLOWER_PATCHES.length)).toEqual(poppies(0));
    expect(poppies(-1)).toEqual(poppies(FLOWER_PATCHES.length - 1));
    for (const patch of [NaN, Infinity, 1.5]) expect(poppies(patch)).toEqual([]);
    for (const kind of ["tulips", "", "constructor"])
      expect(flowers([{ kind, patch: 0 }])).toEqual([]);
  });
});

describe("the places", () => {
  it("has five spots, and places to stand that need nothing opened", () => {
    expect(SPOTS).toHaveLength(5);
    expect(placesFor(["glade"]).map((p) => p.id)).toEqual(["left", "right", "spring", "front"]);
    expect(placesFor(EVERYTHING)).toEqual(VISITOR_PLACES);
    expect(VISITOR_PLACES.length).toBeGreaterThanOrEqual(5);
  });

  it("keeps everyone inside the safe part, and easy to tap on a phone", () => {
    const check = (list: typeof SPOTS, base: number) => {
      for (const spot of list) {
        const half = (base * spot.scale) / 2;
        expect(spot.x - half).toBeGreaterThanOrEqual(SAFE.left);
        expect(spot.x + half).toBeLessThanOrEqual(SAFE.right);
        expect(spot.y).toBeLessThanOrEqual(SAFE.bottom);
        const { size, reach } = boxAt(spot, base * 0.36, 320, 460);
        expect(size + reach * 2).toBeGreaterThanOrEqual(48);
      }
    };
    check(SPOTS, THING_SIZE);
    check(VISITOR_PLACES, VISITOR_SIZE);
  });

  it("stands a drawing on its feet", () => {
    const [spot] = SPOTS;
    const box = boxAt(spot!, 100, 390, 560, 0.9);
    expect(box.top + box.size * 0.9).toBeCloseTo(toScreen(spot!, 390, 560).y);
    expect(box.left + box.size / 2).toBeCloseTo(toScreen(spot!, 390, 560).x);
  });

  it("grows no flowers up in front of a thing, which is always drawn over them", () => {
    for (const spot of SPOTS)
      for (const patch of FLOWER_PATCHES.filter((p) => p.y > spot.y)) {
        const reach = 46 * patch.scale + (THING_SIZE * spot.scale) / 2;
        const top = patch.y - 39 * patch.scale;
        expect(Math.abs(patch.x - spot.x) > reach || top > spot.y).toBe(true);
      }
  });

  it("covers any box from the middle", () => {
    expect(fit(390, 560)).toEqual({ scale: 1, left: -195, top: 0 });
    expect(toScreen({ x: 390, y: 280 }, 768, 1024)).toEqual({ x: 384, y: 512 });
    for (const [w, h] of [
      [320, 533],
      [390, 560],
      [768, 560],
      [768, 496],
    ] as const) {
      const [a, b] = [
        toScreen({ x: SAFE.left, y: SAFE.top }, w, h),
        toScreen({ x: SAFE.right, y: SAFE.bottom }, w, h),
      ];
      expect(a.x).toBeGreaterThanOrEqual(-1);
      expect(a.y).toBeGreaterThanOrEqual(-1);
      expect(b.x).toBeLessThanOrEqual(w + 1);
      expect(b.y).toBeLessThanOrEqual(h + 1);
    }
  });
});

describe("GladeScene", () => {
  const props: GladeSceneProps = {
    width: 390,
    height: 560,
    phase: "night",
    areas: ["glade", "pond"],
    spring: "low",
    flowers: BEDS,
    calm: true,
  };

  it("draws in every phase with what is put over it, moving or still", async () => {
    for (const phase of ["dawn", "day", "dusk", "night"] as const)
      for (const calm of [true, false]) {
        const view = await render(
          <GladeScene {...props} phase={phase} calm={calm}>
            <Text>Robin</Text>
          </GladeScene>,
        );
        expect(screen.getByText("Robin")).toBeTruthy();
        await view.unmount();
      }
    // Eight whole pictures: well over the usual five seconds on a busy machine.
  }, 60_000);

  it("waits for a size", async () => {
    for (const [width, height] of [
      [0, 0],
      [390, 0],
      [0, 560],
    ] as const) {
      const view = await render(<GladeScene {...props} width={width} height={height} />);
      expect(screen.toJSON()).toBeNull();
      await view.unmount();
    }
  });

  it("survives flowers with names it could trip over", async () => {
    const odd = [{ kind: 'a:"b",c', patch: 0 }];
    await render(<GladeScene {...props} flowers={odd} />);
    expect(screen.toJSON()).not.toBeNull();
  });
});
