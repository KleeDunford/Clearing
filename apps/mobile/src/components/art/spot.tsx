import type { SpotName } from "@clearing/content";
import { useId, useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Svg, { Defs, G, LinearGradient, Path, Stop } from "react-native-svg";
import { size as sizes, useTheme } from "@/theme";
import { drawings, SHEET } from "./drawings";
import type { Drawing, Tone } from "./drawings";
import { brush } from "./ink";
import { artDark, artLight } from "./palette";
import { draw } from "./strokes";
import type { Strokes, Trim } from "./strokes";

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
  /** On a dark page. Follows the app's own look unless it is given. */
  dark?: boolean;
}

/** A small ink and watercolour drawing. Decorative: what it shows is always said in words too. */
export function Spot({
  name,
  size = 120,
  trim,
  dark,
}: Partial<Omit<SketchProps, "drawing">> & { name: SpotName }) {
  return <Sketch drawing={drawings[name]} size={size} trim={trim} dark={dark} />;
}

/** The same pen and brush, for a drawing that belongs to one feature and is kept in its folder. */
export function Sketch({ drawing, size, trim = false, dark }: SketchProps) {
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
      <Painted strokes={strokes} onDark={dark} />
    </Svg>
  );
}

function Painted({
  strokes: { washes, ink, dark, light },
  onDark,
}: {
  strokes: Strokes;
  onDark?: boolean;
}) {
  const { isDark } = useTheme();
  const art = (onDark ?? isDark) ? artDark : artLight;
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
      {dark ? <Path d={dark} fill={art.dark} /> : null}
      <Path d={ink} fill={art.ink} />
      {light ? <Path d={light} fill={art.light} /> : null}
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
