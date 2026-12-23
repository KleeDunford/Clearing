/**
 * The small painted things that belong to the picture but to nobody in it: the place kept open for
 * a guest, the meal that is set out, and the sign that somebody has something to say. Made with the
 * scene's own brush and paints, so they change with the light like everything round them.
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
          [0, "sun", 0.9],
          [0.55, "sun", 0.5],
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
      fill: "cloud",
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
    { d: polygon(cloth), fill: "cloud", edge: "ink", edgeWidth: 1.2 },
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
    { d: closed(loaf), fill: "bark", edge: "ink", edgeWidth: 1.3 },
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

/** A small round of paper over somebody's head. */
function says(): Mark[] {
  const r = seeded("something to say");
  const balloon = ragged(oval(60, 46, 50, 38, 12), 0.05, 1, r);
  return [
    { d: leaf(40, 72, 40, 11, 1.25), fill: "glint", edge: "ink", edgeWidth: 5 },
    { d: closed(balloon), fill: "glint", edge: "ink", edgeWidth: 5 },
    { d: leaf(42, 68, 30, 8, 1.25), fill: "glint" },
    { d: dot(38, 46, 6) + dot(60, 46, 6) + dot(82, 46, 6), fill: "ink" },
  ];
}

const DRAWINGS = { openSpot: openSpot(), meal: meal(), says: says() };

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

const styles = StyleSheet.create({ bit: { pointerEvents: "none" } });
