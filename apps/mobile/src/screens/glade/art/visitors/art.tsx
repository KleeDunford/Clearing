import { useId } from "react";
import Svg, { Defs, LinearGradient, Path, RadialGradient, Stop } from "react-native-svg";
import type { Layer, Mark } from "./pen";

/** The drawings say nothing to a screen reader. What is around them carries the words. */
export const decorative = {
  accessible: false,
  importantForAccessibility: "no-hide-descendants",
  "aria-hidden": true,
} as const;

/** Puts pen marks on the screen. */
export function Art({ marks, size, box }: { marks: Mark[]; size: number; box: string }) {
  const uid = useId();
  const id = (index: number) => `${uid}${index}`;
  return (
    <Svg width={size} height={size} viewBox={box}>
      <Defs>
        {marks.map(({ fill, opacity = 1, fade, soft }, i) =>
          fade ? (
            <LinearGradient
              key={i}
              id={id(i)}
              gradientUnits="userSpaceOnUse"
              x1={fade[0]}
              y1={fade[1]}
              x2={fade[2]}
              y2={fade[3]}
            >
              <Stop offset={0} stopColor={fill} stopOpacity={opacity} />
              <Stop offset={1} stopColor={fill} stopOpacity={opacity * 0.15} />
            </LinearGradient>
          ) : soft ? (
            <RadialGradient key={i} id={id(i)} cx="50%" cy="50%" r="50%">
              <Stop offset={0} stopColor={fill} stopOpacity={opacity} />
              <Stop offset={1} stopColor={fill} stopOpacity={0} />
            </RadialGradient>
          ) : null,
        )}
      </Defs>
      {marks.map(({ d, fill, opacity = 1, wash, fade, soft }, i) => (
        <Path
          key={i}
          d={d}
          fill={fade || soft ? `url(#${id(i)})` : fill}
          fillOpacity={fade || soft ? 1 : opacity}
          {...(wash && { stroke: fill, strokeWidth: 1, strokeOpacity: opacity * 0.45 })}
        />
      ))}
    </Svg>
  );
}

/**
 * How far down its box everyone and everything stands. A scene that puts something on the ground at
 * `y` draws its box at `y - size * STANDS_AT`.
 */
export const STANDS_AT = 0.92;

/** Small drawings need a heavier line to be read, large ones a finer one. */
export const lineWeight = (size: number) => (size < 90 ? 1.4 : size < 160 ? 1.1 : 0.85);

const kept = new Map<string, Layer[]>();

/** Works a drawing out the first time it is asked for, then keeps it. */
export function once(key: string, draw: () => Layer[]): Layer[] {
  let layers = kept.get(key);
  if (!layers) kept.set(key, (layers = draw()));
  return layers;
}
