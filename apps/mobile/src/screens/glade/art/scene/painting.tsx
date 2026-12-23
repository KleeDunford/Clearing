/** Puts marks on the page: one Svg per layer, in the paints of one phase. */
import { memo, useId } from "react";
import Svg, { Defs, G, LinearGradient, Path, RadialGradient, Stop } from "react-native-svg";
import type { Fade, Mark } from "./brush";
import type { Palette } from "./palette";

/** Part of the picture, in VIEW units. */
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

function Gradient({ id, fade, palette }: { id: string; fade: Fade; palette: Palette }) {
  const stops = fade.stops.map(([at, tone, opacity]) => (
    <Stop key={at} offset={at} stopColor={palette[tone]} stopOpacity={opacity} />
  ));
  return fade.down ? (
    <LinearGradient
      id={id}
      gradientUnits="userSpaceOnUse"
      x1={0}
      x2={0}
      y1={fade.down[0]}
      y2={fade.down[1]}
    >
      {stops}
    </LinearGradient>
  ) : (
    <RadialGradient id={id} cx="50%" cy="50%" fx="50%" fy="50%" r="50%">
      {stops}
    </RadialGradient>
  );
}

/**
 * `box` is the part of the picture to show, stretched over `width` x `height` on the screen.
 * Give it the same `marks` and `box` objects each time and it is not drawn again.
 */
export const Painting = memo(function Painting({
  marks,
  palette,
  box,
  width,
  height,
}: {
  marks: readonly Mark[];
  palette: Palette;
  box: Box;
  width: number;
  height: number;
}) {
  // Gradient names are shared by the whole page on the web, so each painting needs its own.
  const id = `glade${useId().replace(/\W/g, "")}`;
  return (
    <Svg width={width} height={height} viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}>
      <Defs>
        {marks.map(({ fill }, i) =>
          typeof fill === "object" ? (
            <Gradient key={i} id={`${id}-${i}`} fade={fill} palette={palette} />
          ) : null,
        )}
      </Defs>
      <G strokeLinecap="round" strokeLinejoin="round">
        {marks.map((m, i) => (
          <Path
            key={i}
            d={m.d}
            fill={
              typeof m.fill === "object" ? `url(#${id}-${i})` : m.fill ? palette[m.fill] : "none"
            }
            fillOpacity={m.opacity ?? 1}
            {...(m.edge && {
              stroke: palette[m.edge],
              strokeWidth: m.edgeWidth ?? 1,
              strokeOpacity: m.edgeOpacity ?? 1,
            })}
          />
        ))}
      </G>
    </Svg>
  );
});
