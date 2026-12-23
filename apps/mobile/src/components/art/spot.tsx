import type { SpotName } from "@clearing/content";
import { useId } from "react";
import Svg, { Defs, G, LinearGradient, Path, Stop } from "react-native-svg";
import { useTheme } from "@/theme";
import { drawings, SHEET } from "./drawings";
import type { Drawing, Tone } from "./drawings";
import { brush, pen } from "./ink";
import { artDark, artLight } from "./palette";

/** Small drawings get a slightly heavier line for their size, as a finer nib would vanish. */
const nib = (size: number) => ((1.35 + (size - 72) * 0.006) * SHEET) / size;

interface Strokes {
  washes: { tone: Tone; strength: number; under: string; over: string }[];
  ink: string;
}
const drawn = new WeakMap<Drawing, Map<number, Strokes>>();

function draw(drawing: Drawing, size: number): Strokes {
  const sizes = drawn.get(drawing) ?? new Map<number, Strokes>();
  drawn.set(drawing, sizes);
  const done = sizes.get(size);
  if (done) return done;
  const { wash, line, fine } = drawing;
  const width = nib(size);
  const strokes: Strokes = {
    washes: wash.map(([tone, path, strength = 1], i) => ({
      tone,
      strength,
      // Two passes of the brush that don't quite agree.
      under: brush(path, 2.2, i + 1),
      over: brush(path, 4, i + 21),
    })),
    ink: pen(line, width, 3) + pen(fine, width * 0.7, 8),
  };
  sizes.set(size, strokes);
  return strokes;
}

/** A small ink and watercolour drawing. Decorative: what it shows is always said in words too. */
export function Spot({ name, size = 120 }: { name: SpotName; size?: number }) {
  return <Sketch drawing={drawings[name]} size={size} />;
}

/** The same pen and brush, for a drawing that belongs to one feature and is kept in its folder. */
export function Sketch({ drawing, size }: { drawing: Drawing; size: number }) {
  const { isDark } = useTheme();
  const art = isDark ? artDark : artLight;
  const id = useId().replace(/\W/g, "");
  const { washes, ink } = draw(drawing, size);
  const tones = [...new Set(washes.map((w) => w.tone))];
  return (
    <Svg
      width={size}
      height={size}
      viewBox={`0 0 ${SHEET} ${SHEET}`}
      aria-hidden
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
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
    </Svg>
  );
}
