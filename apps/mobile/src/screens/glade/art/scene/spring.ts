/** The spring, in the middle distance. Full and bright, or low and still, and never dry. */
import {
  between,
  closed,
  leaf,
  line,
  many,
  oval,
  pen,
  polygon,
  ragged,
  seeded,
  wash,
  type Mark,
  type Oval,
  type Point,
} from "./brush";
import { tufts } from "./wood";

/** Where the water is, for everything that glints or glows there. */
export const SPRING: Point = [372, 298];

/** Stones that sit in the ground: flat underneath, shaded on the right, mossy on top. */
export function stones(list: readonly Oval[], key: string): Mark[] {
  const r = seeded(key);
  const shapes = list.map(([x, y, rx, ry]) =>
    ragged(oval(x, y, rx, ry, 7), 0.22, 1, r).map(([a, b]): Point => [
      a,
      Math.min(b, y + ry * 0.7),
    ]),
  );
  const shade = ([x, y, rx, ry]: Oval, k: number) =>
    closed(
      ragged(
        [
          [x - rx * 0.7 * k, y + ry * 0.72],
          [x - rx * 0.1, y + ry * 0.1],
          [x + rx * 0.9, y - ry * 0.45],
          [x + rx * 0.95, y + ry * 0.7],
        ],
        0.2,
        1,
        r,
      ),
    );
  return [
    { d: shapes.map(polygon).join(""), fill: "stone" },
    { d: list.map((s) => shade(s, 1.1)).join(""), fill: "stoneShade", opacity: 0.32 },
    { d: list.map((s) => shade(s, 0.4)).join(""), fill: "stoneShade", opacity: 0.4 },
    {
      d: list
        .map(([x, y, rx, ry]) =>
          many(5, () =>
            leaf(
              x + between(r, -0.7, 0.4) * rx,
              y - ry * between(r, 0.5, 0.95),
              rx * 0.4,
              ry * 0.2,
              between(r, -0.3, 0.3),
            ),
          ),
        )
        .join(""),
      fill: "moss",
      opacity: 0.7,
    },
    {
      d: shapes.map((s) => pen([...s, s[0]!, s[1]!], 1, r, 99)).join(""),
      fill: "ink",
      opacity: 0.72,
    },
  ];
}

export function spring(full: boolean): Mark[] {
  const r = seeded("spring");
  const [x, y] = SPRING;
  const pool = (rx: number, ry: number, dy: number) =>
    closed(ragged(oval(x, y + dy, rx, ry, 9), 0.1, 1, r));
  return [
    ...wash(oval(x, y + 6, 64, 19, 9), "grassDeep", "round the spring", {
      layers: 3,
      opacity: 0.15,
      rim: 0,
    }),
    ...stones([[x - 7, y - 28, 14, 9]], "spring top"),
    ...stones(
      [
        [x - 26, y - 13, 16, 11],
        [x + 28, y - 11, 14, 10],
      ],
      "spring back",
    ),
    ...stones([[x + 1, y - 15, 18, 13]], "spring head"),
    { d: pool(41, 12, 1), fill: "waterDeep" },
    ...(full
      ? ([
          { d: pool(38, 10, 0), fill: "water", opacity: 0.9 },
          {
            d: many(5, (i) => leaf(x - 24 + i * 11, y - 7, 9, 2.4, Math.PI / 2)),
            fill: "waterDeep",
            opacity: 0.35,
          },
          {
            d:
              line([
                [x - 26, y + 1],
                [x - 8, y],
              ]) +
              line([
                [x + 2, y + 5],
                [x + 22, y + 4],
              ]) +
              line([
                [x - 14, y + 7],
                [x - 2, y + 7],
              ]),
            edge: "ink",
            edgeWidth: 0.5,
            edgeOpacity: 0.45,
          },
        ] satisfies Mark[])
      : ([
          // Lower: a dark, damp rim of stone shows above water that holds a piece of the sky.
          { d: pool(39, 10.5, 1), fill: "stoneShade", opacity: 0.45 },
          { d: pool(29, 6.5, 4.5), fill: "waterDeep" },
          { d: pool(26, 5.4, 4.5), fill: "water", opacity: 0.75 },
        ] satisfies Mark[])),
    ...stones(
      [
        [x - 43, y, 10, 7],
        [x - 32, y + 10, 13, 7],
        [x + 15, y + 14, 14, 6.5],
        [x + 35, y + 8, 13, 8],
        [x + 46, y - 3, 9, 6],
      ],
      "spring front",
    ),
    // Where it runs over between the two front stones.
    ...(full
      ? ([
          {
            d: closed([
              [x - 19, y + 7],
              [x - 5, y + 8],
              [x - 4, y + 15],
              [x + 4, y + 19],
              [x - 2, y + 23],
              [x - 17, y + 24],
              [x - 27, y + 20],
              [x - 18, y + 14],
            ]),
            fill: "water",
            edge: "waterDeep",
            edgeWidth: 0.8,
            edgeOpacity: 0.6,
          },
          {
            d:
              many(5, (i) =>
                leaf(x - 16.5 + i * 2.6, y + 8, between(r, 5, 9), 0.7, 1.5 + (2 - i) * 0.12),
              ) +
              leaf(x - 22, y + 20.5, 15, 0.9, 0.05) +
              leaf(x - 13, y + 17.5, 13, 0.8, 0.05),
            fill: "waterDeep",
            opacity: 0.55,
          },
        ] satisfies Mark[])
      : []),
    {
      d:
        tufts(8, 13, () => [x + between(r, -58, -34), y + between(r, 13, 19)], r) +
        tufts(8, 13, () => [x + between(r, 24, 58), y + between(r, 14, 20)], r) +
        tufts(5, 10, () => [x + between(r, -52, -40), y + between(r, -4, 0)], r),
      fill: "grassDeep",
      opacity: 0.85,
    },
  ];
}

/** A candle in a jar, set on the back stones in the evening: the warm middle of the night. */
export function lamp(): Mark[] {
  const [x, y] = [SPRING[0] + 27, SPRING[1] - 25];
  return [
    {
      d: `M${x - 4} ${y - 5}q-1 6 0 10q4 1.6 8 0q1 -4 0 -10z`,
      fill: "lamp",
      opacity: 0.55,
      edge: "glint",
      edgeWidth: 0.7,
      edgeOpacity: 0.6,
    },
    { d: `M${x - 2.6} ${y + 5}v-4.4h5.2v4.4z`, fill: "stone" },
    { d: `M${x} ${y - 5}q3 3.4 0 5.6q-3 -2.2 0 -5.6z`, fill: "glint" },
    { d: `M${x - 4} ${y - 5}q4 -9 8 0`, edge: "ink", edgeWidth: 0.6, edgeOpacity: 0.8 },
  ];
}
