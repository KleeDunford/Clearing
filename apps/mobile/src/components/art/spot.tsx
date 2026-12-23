import type { SpotName } from "@clearing/content";
import { useId, useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Svg, { Defs, G, LinearGradient, Path, Stop } from "react-native-svg";
import { size as sizes, useTheme } from "@/theme";
import { drawings, SHEET } from "./drawings";
import type { Drawing, Tone } from "./drawings";
import { bounds, brush, pen } from "./ink";
import { artDark, artLight } from "./palette";

/** Small drawings get a slightly heavier line for their size, as a finer nib would vanish. */
const nib = (size: number) => ((1.35 + (size - 72) * 0.006) * SHEET) / size;

/** How much of the sheet shows. */
type Trim = boolean | "square";
interface Strokes {
  washes: { tone: Tone; strength: number; under: string; over: string }[];
  ink: string;
  /** Left, top, width and height of the part of the sheet that shows. */
  box: readonly [number, number, number, number];
}
const WHOLE = [0, 0, SHEET, SHEET] as const;
const drawn = new WeakMap<Drawing, Map<string, Strokes>>();

function draw(drawing: Drawing, size: number, trim: Trim): Strokes {
  const done = drawn.get(drawing) ?? new Map<string, Strokes>();
  drawn.set(drawing, done);
  const key = `${size}${trim}`;
  const before = done.get(key);
  if (before) return before;
  const { wash, line, fine } = drawing;
  const washes = wash.map(([tone, path, strength = 1], i) => ({
    tone,
    strength,
    // Two passes of the brush that don't quite agree.
    under: brush(path, 2.2, i + 1),
    over: brush(path, 4, i + 21),
  }));
  const inked = (width: number) => pen(line, width, 3) + pen(fine, width * 0.7, 8);
  let ink = inked(nib(size));
  let box: Strokes["box"] = WHOLE;
  if (trim) {
    box = bounds(ink + washes.map((w) => w.under + w.over).join(""));
    if (trim === "square") {
      const [x, y, w, h] = box;
      const side = Math.max(w, h);
      box = [x - (side - w) / 2, y - (side - h) / 2, side, side];
    }
    // It comes out larger without its air, so the pen is chosen again.
    ink = inked(nib((size * SHEET) / box[3]));
  }
  const strokes = { washes, ink, box };
  done.set(key, strokes);
  return strokes;
}

interface SketchProps {
  drawing: Drawing;
  /** The side of the square sheet it is on, in points. With `trim`, how tall the drawing is. */
  size: number;
  /**
   * Cuts off the air round the drawing, so that it starts right at the edge of the words above or
   * under it. Its width is then its own. "square" keeps it in the middle of a square, as large as
   * fits: for a very small one.
   */
  trim?: Trim;
}

/** A small ink and watercolour drawing. Decorative: what it shows is always said in words too. */
export function Spot({
  name,
  size = 120,
  trim,
}: Partial<Omit<SketchProps, "drawing">> & { name: SpotName }) {
  return <Sketch drawing={drawings[name]} size={size} trim={trim} />;
}

/** The same pen and brush, for a drawing that belongs to one feature and is kept in its folder. */
export function Sketch({ drawing, size, trim = false }: SketchProps) {
  const strokes = draw(drawing, size, trim);
  const { box } = strokes;
  return (
    <Svg
      width={(size * box[2]) / box[3]}
      height={size}
      viewBox={box.join(" ")}
      aria-hidden
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      <Painted strokes={strokes} />
    </Svg>
  );
}

function Painted({ strokes: { washes, ink } }: { strokes: Strokes }) {
  const { isDark } = useTheme();
  const art = isDark ? artDark : artLight;
  const id = useId().replace(/\W/g, "");
  const tones = [...new Set(washes.map((w) => w.tone))];
  return (
    <>
      <Defs>
        {tones.map((tone) => (
          <LinearGradient key={tone} id={id + tone} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={art[tone]} stopOpacity={art.thin} />
            <Stop offset="1" stopColor={art[tone]} stopOpacity={art.full} />
          </LinearGradient>
        ))}
      </Defs>
      {washes.map(({ tone, strength, under, over }, i) => (
        <G key={i} opacity={strength}>
          <Path
            d={under}
            fill={`url(#${id}${tone})`}
            stroke={art[tone]}
            strokeWidth={0.9}
            strokeOpacity={art.rim}
          />
          <Path d={over} fill={`url(#${id}${tone})`} opacity={0.6} />
        </G>
      ))}
      <Path d={ink} fill={art.ink} />
    </>
  );
}

/** A quiet colour the drawing doesn't have yet, for the ground it stands on. */
const groundFor = ({ wash }: Drawing): Tone =>
  (["leaf", "sky", "honey"] as const).find((t) => !wash.some(([tone]) => tone === t)) ?? "stone";

/**
 * A drawing as the picture of a page: as wide as the words, on one loose wash that runs from edge
 * to edge of them. For a lesson's card, a room, the top of a page.
 */
export function Plate({ name, height = 190 }: { name: SpotName; height?: number }) {
  const { isDark } = useTheme();
  const art = isDark ? artDark : artLight;
  const window = useWindowDimensions();
  const [room, setRoom] = useState(Math.min(window.width - 44, sizes.page));
  // On a wide page it stays a picture instead of becoming a stripe.
  const width = Math.min(room, height * 2.2);
  const across = (width / height) * SHEET;
  const tone = groundFor(drawings[name]);
  const at = (x: number, y: number) => `${((x * across) / 100).toFixed(1)} ${y}`;
  const ground = `M${at(3, 78)}R${[
    at(12, 58),
    at(30, 48),
    at(52, 45),
    at(74, 50),
    at(90, 62),
    at(97, 82),
    at(91, 101),
    at(72, 111),
    at(44, 113),
    at(18, 107),
    at(5, 95),
    at(3, 78),
  ].join(" ")}Z`;
  return (
    <View
      onLayout={(e) => setRoom(e.nativeEvent.layout.width)}
      style={styles.plate}
      aria-hidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={width} height={height} viewBox={`0 0 ${across} ${SHEET}`}>
        <Path d={brush(ground, 3, 5)} fill={art[tone]} opacity={0.2} />
        <Path d={brush(ground, 6, 12)} fill={art[tone]} opacity={0.16} />
        <G transform={`translate(${(across - SHEET) / 2} 0)`}>
          <Painted strokes={draw(drawings[name], height, false)} />
        </G>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({ plate: { width: "100%" } });
