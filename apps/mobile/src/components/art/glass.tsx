import { useEffect, useRef, useState } from "react";
import Svg, { G, Path } from "react-native-svg";
import { useTheme } from "@/theme";
import { brush, oval, pen } from "./ink";
import { artDark, artLight } from "./palette";

/** The sheet the glass is drawn on. */
const WIDTH = 120;
const HEIGHT = 150;
const RIM = 14;
const FOOT = 140;
/** Where the water stands at 0 and at 10. */
const DRY = FOOT - 6;
const FULL = RIM + 13;

/** Glasses are a little narrower at the foot. This is the left side; the right is its mirror. */
const side = (y: number) => 9 + ((y - RIM) / (FOOT - RIM)) * 12;
const across = (y: number) => WIDTH - side(y);

const OUTLINE =
  `M${side(RIM)} ${RIM}L${side(FOOT)} ${FOOT - 2}R40 ${FOOT + 2.5} 60 ${FOOT + 4} 80 ${FOOT + 2.5} ${across(FOOT)} ${FOOT - 2}` +
  `L${across(RIM)} ${RIM}${oval(60, RIM, 60 - side(RIM), 6.5)}`;
/** A thick foot, and light down one side. */
const DETAIL = `M${side(FOOT) + 3} ${FOOT - 7}R42 ${FOOT - 3.5} 60 ${FOOT - 2.5} 78 ${FOOT - 3.5} ${across(FOOT) - 3} ${FOOT - 7}`;
const SHINE = `M${side(32) + 8} 32L${side(60) + 8} 60`;

const heightOf = (level: number) => DRY - (level / 10) * (DRY - FULL);

/** As wide as this for its height. */
export const GLASS_SHAPE = WIDTH / HEIGHT;

/** The level at a point this far down the drawing: 0 at its top edge, 1 at its bottom edge. */
export function levelAt(down: number): number {
  return Math.min(10, Math.max(0, Math.round(((DRY - down * HEIGHT) / (DRY - FULL)) * 10)));
}

/**
 * A drawn glass of water, 0 to 10: how much something weighs, never how well it went. The water
 * runs up or down to a new level. Without a level it is empty, with a dashed line for the water to
 * come. Decorative: the number is always said in words too.
 */
export function Glass({
  level,
  height,
  seed = 3,
}: {
  level: number | null;
  height: number;
  /** Glasses side by side are drawn by the same hand, not printed: give each its own. */
  seed?: number;
}) {
  const { isDark } = useTheme();
  const art = isDark ? artDark : artLight;
  const [ink] = useState(() => pen(OUTLINE, 2.1, seed) + pen(DETAIL, 1.3, seed + 5));
  const [shine] = useState(() => pen(SHINE, 1.3, seed + 2));
  const y = heightOf(useRunning(level ?? 0));
  return (
    <Svg
      width={height * GLASS_SHAPE}
      height={height}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      aria-hidden
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      <Water y={y} seed={seed} colors={art} />
      {level === null && (
        <Path
          d={`M${side(80) + 3} 80Q60 85 ${across(80) - 3} 80`}
          stroke={art.ink}
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeDasharray="6 7"
          strokeOpacity={0.55}
          fill="none"
        />
      )}
      <Path d={shine} fill={art.ink} opacity={0.35} />
      <Path d={ink} fill={art.ink} />
    </Svg>
  );
}

/** From the foot up to here. */
function Water({ y, seed, colors }: { y: number; seed: number; colors: typeof artLight }) {
  const deep = DRY - y;
  if (deep < 0.5) return null;
  // Begun at the foot, so the brush lands in the same place whatever the level, and only the
  // surface moves.
  const body = `M${side(FOOT) + 3} ${FOOT - 5}L${across(FOOT) - 3} ${FOOT - 5}L${across(y) - 3} ${y}L${side(y) + 3} ${y}Z`;
  // The surface is a thinner oval when there is hardly room for one.
  const surface = oval(60, y, 57 - side(y), Math.min(5.5, 1 + deep / 3));
  return (
    <G>
      <Path d={brush(body, 1.4, seed)} fill={colors.sky} opacity={0.42} />
      <Path d={brush(body, 2.6, seed + 20)} fill={colors.sky} opacity={0.34} />
      <Path d={brush(surface, 0.4, seed)} fill={colors.sky} opacity={0.3} />
      <Path d={pen(surface, 1.2, seed)} fill={colors.ink} />
    </G>
  );
}

const RUNS_FOR = 260;

/** Follows a level the way water does: quickly at first, then settling. At once when `calm`. */
function useRunning(to: number): number {
  const { calm } = useTheme();
  const [at, setAt] = useState(to);
  const last = useRef(to);
  useEffect(() => {
    const from = last.current;
    if (from === to) return;
    if (calm) {
      last.current = to;
      return;
    }
    let frame = 0;
    let start: number | null = null;
    const run = (time: number) => {
      start ??= time;
      const part = Math.min(1, (time - start) / RUNS_FOR);
      last.current = to + (from - to) * (1 - part) ** 3;
      setAt(last.current);
      if (part < 1) frame = requestAnimationFrame(run);
    };
    frame = requestAnimationFrame(run);
    return () => cancelAnimationFrame(frame);
  }, [to, calm]);
  return calm ? to : at;
}
