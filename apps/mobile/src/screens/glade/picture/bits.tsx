/**
 * The small painted things that belong to the picture but to nobody in it: the place kept open for
 * a guest, and the meal that is set out. Made with the scene's own brush and paints, so they change
 * with the light like everything round them.
 */
import { StyleSheet, View } from "react-native";
import type { GladePhase } from "../art/scene";
import {
  between,
  blade,
  closed,
  dot,
  leaf,
  line,
  many,
  oval,
  ovals,
  polygon,
  ragged,
  seeded,
} from "../art/scene/brush";
import type { Mark, Point } from "../art/scene/brush";
import { Painting } from "../art/scene/painting";
import { PALETTES } from "../art/scene/palette";
import type { Tone } from "../art/scene/palette";

/** Every drawing is made in this square, and stands on its floor at 110, as the things do. */
const SHEET = { x: 0, y: 0, width: 120, height: 120 };

/** Grass somebody could sit down on, in a patch of light, with daisies round it. */
function openSpot(): Mark[] {
  const r = seeded("a place kept open");
  const rim = (degrees: number): Point => {
    const a = (degrees * Math.PI) / 180;
    return [60 + 47 * Math.cos(a), 101 + 13 * Math.sin(a)];
  };
  const grass = (from: number, to: number, count: number, height: number) =>
    many(count, (i) => {
      const [x, y] = rim(from + ((to - from) * (i + r() * 0.7)) / count);
      const lean = (x - 60) * 0.13;
      return many(3, (k) =>
        blade(x + (k - 1) * 2.4, y, height * between(r, 0.6, 1.1), lean + (k - 1) * 3, 2),
      );
    });
  const daisies: Point[] = [
    [17, 92],
    [28, 111],
    [44, 86],
    [97, 88],
    [104, 101],
    [86, 113],
  ];
  return [
    {
      d: closed(oval(60, 101, 60, 20, 14)),
      fill: {
        stops: [
          [0, "sun", 0.6],
          [0.55, "sun", 0.3],
          [1, "sun", 0],
        ],
      },
    },
    { d: grass(195, 345, 13, 13), fill: "grassDeep", opacity: 0.6 },
    { d: grass(150, 30, 7, 8), fill: "grassDeep", opacity: 0.6 },
    { d: daisies.map(([x, y]) => blade(x - 0.6, y + 8, 8, 0.6, 1.6)).join(""), fill: "leafNear" },
    {
      d: daisies
        .map(([x, y]) =>
          many(7, (i) => {
            const a = (i / 7) * Math.PI * 2;
            return dot(x + 3.5 * Math.cos(a), y + 2.7 * Math.sin(a), 1.9);
          }),
        )
        .join(""),
      fill: "blossom",
    },
    { d: daisies.map(([x, y]) => dot(x, y, 1.8)).join(""), fill: "primroseHeart" },
  ];
}

const STRIPES = ovals("36 91 56 112, 53 90 75 109, 70 88 92 107, 26 100 92 92, 32 108 100 99");

/** A cloth on the grass, with a loaf and a bowl of berries. */
function meal(): Mark[] {
  const r = seeded("a meal set out");
  const cloth: Point[] = [
    [20, 93],
    [84, 86],
    [108, 105],
    [38, 115],
  ];
  const bowl: Point[] = [
    [68, 88],
    [97, 87],
    [92, 99],
    [82, 102],
    [73, 99],
  ];
  const loaf = ragged(oval(51, 90, 16, 10, 9), 0.08, 1, r);
  return [
    { d: closed(oval(64, 108, 54, 11, 10)), fill: "shadow", opacity: 0.3 },
    { d: polygon(cloth), fill: "blossom", edge: "ink", edgeWidth: 1.2 },
    {
      d: STRIPES.map(([x1, y1, x2, y2]) =>
        line([
          [x1, y1],
          [x2, y2],
        ]),
      ).join(""),
      edge: "poppy",
      edgeWidth: 2.4,
      edgeOpacity: 0.55,
    },
    { d: closed(loaf), fill: "primroseHeart", edge: "ink", edgeWidth: 1.3 },
    { d: leaf(40, 94, 24, 5, 0.05), fill: "barkShade", opacity: 0.45 },
    { d: leaf(46, 83, 7, 1.2, 1.2) + leaf(54, 82, 7, 1.2, 1.2), fill: "ink", opacity: 0.8 },
    {
      d: many(9, (i) => dot(74 + (i % 5) * 4.4, 86 - (i > 4 ? 4 : 0) + between(r, -1, 1), 3)),
      fill: "fruit",
      edge: "ink",
      edgeWidth: 0.6,
    },
    { d: closed(bowl), fill: "stone", edge: "ink", edgeWidth: 1.3 },
  ];
}

/** One small bird, about 26 long, standing at x, y. `down` is how far it has bent to the seeds. */
function smallBird(x: number, y: number, facing: 1 | -1, down: number, back: Tone): Mark[] {
  const to = (points: Point[]): Point[] => points.map(([px, py]) => [x + px * facing, y + py]);
  const head: Point = [8 + down * 3, -19 + down * 11];
  const [hx, hy] = head;
  return [
    { d: closed(to(oval(0, 1, 13, 2.6, 8))), fill: "shadow", opacity: 0.35 },
    ...[-2, 3].map((leg) => ({
      d: line(to([[leg, -7], [leg + 1, 0]])), // prettier-ignore
      edge: "ink" as const,
      edgeWidth: 1,
    })),
    // The tail, then the body, then the head over it.
    { d: polygon(to([[-7, -14 - down * 2], [-20, -15 - down * 6], [-19, -11 - down * 6], [-6, -9]])), fill: back, edge: "ink", edgeWidth: 0.8 }, // prettier-ignore
    { d: closed(to([[-10, -13 - down], [-3, -19], [7, -17 + down * 3], [10, -10 + down], [4, -4], [-5, -5]])), fill: "stone", edge: "ink", edgeWidth: 1 }, // prettier-ignore
    { d: closed(to([[hx - 6, hy - 1], [hx - 1, hy - 6.5], [hx + 5, hy - 2], [hx + 3, hy + 4], [hx - 4, hy + 4]])), fill: back, edge: "ink", edgeWidth: 1 }, // prettier-ignore
    { d: closed(to([[-11, -13 - down * 2], [-3, -17], [4, -13], [-2, -8], [-12, -10 - down * 2]])), fill: back, edge: "ink", edgeWidth: 0.7 }, // prettier-ignore
    { d: polygon(to([[hx + 4, hy - 2], [hx + 9, hy + 0.5 + down * 3], [hx + 4, hy + 2]])), fill: "primroseHeart", edge: "ink", edgeWidth: 0.6 }, // prettier-ignore
    { d: to([[hx + 1.2, hy - 1.4]]).map(([ex, ey]) => dot(ex, ey, 1)).join(""), fill: "ink" }, // prettier-ignore
  ];
}

/** Three of them on the grass, and the seeds they came for. */
function birds(): Mark[] {
  const r = seeded("small birds");
  return [
    { d: many(16, () => dot(between(r, 34, 92), between(r, 100, 113), between(r, 0.8, 1.3))), fill: "primroseHeart", edge: "ink", edgeWidth: 0.3 }, // prettier-ignore
    ...smallBird(82, 93, -1, 0, "barkShade"),
    ...smallBird(30, 103, 1, 1, "barkShade"),
    ...smallBird(74, 112, 1, 0.75, "bluebellShade"),
  ];
}

const DRAWINGS = {
  openSpot: openSpot(),
  meal: meal(),
  birds: birds(),
};

export function Bit({
  name,
  size,
  phase,
}: {
  name: keyof typeof DRAWINGS;
  size: number;
  phase: GladePhase;
}) {
  return (
    <View style={[styles.bit, { width: size, height: size }]} aria-hidden>
      <Painting
        marks={DRAWINGS[name]}
        palette={PALETTES[phase]}
        box={SHEET}
        width={size}
        height={size}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bit: { pointerEvents: "none" },
});
