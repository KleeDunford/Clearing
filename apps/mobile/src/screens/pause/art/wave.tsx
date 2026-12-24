/**
 * The wave in "Ride it out". Three strips of painted water, one behind another. The middle one is
 * the pull: it builds, it peaks and it eases, and then it does it again, each time a little
 * differently against the other two. Nothing on it counts or fills up.
 *
 * Every strip is painted once and then only moved, so a phone never has to draw it again.
 */
import { memo, useId } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Animated from "react-native-reanimated";
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { brush, pen } from "@/components/art/ink";
import { artDark, artLight } from "@/components/art/palette";
import { size, space, useTheme } from "@/theme";

/** The strips are painted wider than the screen, so their ends never show as they sway. */
const WIDE = 520;
const TALL = 210;
/** What the words keep clear on each side. The water runs past it, to the edge of the screen. */
const MARGIN = space.xl - 2;

interface Strip {
  /** The top edge of the water, left to right. */
  edge: string;
  /** Fine lines that follow it. */
  fine: string;
  strength: number;
  /** Where the water has thinned to nothing, at its highest. */
  fade: number;
  /** How far it moves, and how long one way takes. */
  move: { x: number; y: number; ms: number };
  /** Where it rests when nothing moves. */
  rest: { x: number; y: number };
}

const STRIPS: Strip[] = [
  {
    edge: "-10 118 40 112 96 118 150 108 214 116 282 106 344 114 404 106 470 114 530 108",
    fine: "M20 128R60 124 96 129M300 118R340 124 386 118",
    strength: 0.55,
    fade: 196,
    move: { x: 10, y: 5, ms: 11_000 },
    rest: { x: 0, y: 0 },
  },
  {
    edge: "-10 150 60 148 120 136 176 104 222 66 262 50 300 62 338 98 388 134 450 148 530 150",
    fine:
      "M150 134R196 104 232 78 262 68 288 74 M206 116R236 94 262 86 282 90" +
      "M322 106R350 130 384 144M306 104R326 126 352 142",
    strength: 0.85,
    fade: 162,
    move: { x: 14, y: 46, ms: 9_000 },
    rest: { x: 0, y: 8 },
  },
  {
    edge: "-10 150 50 158 110 150 172 146 236 154 300 160 362 152 424 146 484 152 530 150",
    fine: "M40 172R84 166 124 172M210 168R252 176 298 172M392 164R430 160 466 168",
    strength: 1,
    fade: 202,
    move: { x: -16, y: 6, ms: 13_000 },
    rest: { x: 0, y: 0 },
  },
];

const painted = STRIPS.map(({ edge, fine }, i) => {
  const [x, y, ...rest] = edge.split(" ");
  const top = `${x} ${y}R${rest.join(" ")}`;
  const water = `M-10 ${TALL + 30}L${top}L530 ${TALL + 30}Z`;
  return {
    under: brush(water, 3, i + 2),
    over: brush(water, 5, i + 31),
    ink: pen(`M${top}`, 1.9, i + 3) + pen(fine, 1.2, i + 9),
  };
});

/** The height that has room for a sheet round a flow: see <Screen>. */
const SHEET_FROM = 560;

/** From one side of the screen to the other, at any height. On a tablet the ends fade into the page. */
export const Wave = memo(function Wave({ height }: { height: number }) {
  const { isDark, calm, color } = useTheme();
  const art = isDark ? artDark : artLight;
  const id = useId().replace(/\W/g, "");
  const { width, height: tall } = useWindowDimensions();
  // What lies under it: the page, or the sheet that a flow is on where there is room for one.
  const under = tall < SHEET_FROM ? color.page : color.card;
  const across = Math.min(width, size.page + 2 * MARGIN);
  const down = height / TALL;
  const along = Math.max(down, across / (WIDE - 60));
  return (
    <View
      style={[styles.sea, { height }]}
      aria-hidden
      importantForAccessibility="no-hide-descendants"
    >
      {STRIPS.map(({ strength, fade, move, rest }, i) => (
        <Animated.View
          key={i}
          style={[
            styles.strip,
            {
              width: WIDE * along,
              height: (TALL + 20) * down,
              marginLeft: (-WIDE * along) / 2,
            },
            calm
              ? { transform: [{ translateX: rest.x * along }, { translateY: rest.y * down }] }
              : {
                  animationName: {
                    from: {
                      transform: [{ translateX: -move.x * along }, { translateY: move.y * down }],
                    },
                    to: {
                      transform: [{ translateX: move.x * along }, { translateY: 0 }],
                    },
                  },
                  animationDuration: move.ms,
                  animationIterationCount: "infinite",
                  animationDirection: "alternate",
                  animationTimingFunction: "ease-in-out",
                },
          ]}
        >
          <Svg
            width="100%"
            height="100%"
            viewBox={`0 0 ${WIDE} ${TALL + 20}`}
            preserveAspectRatio="none"
          >
            <Defs>
              <LinearGradient
                id={`${id}${i}`}
                gradientUnits="userSpaceOnUse"
                x1="0"
                y1="50"
                x2="0"
                y2={fade}
              >
                <Stop offset="0" stopColor={art.sky} stopOpacity={art.full} />
                <Stop offset="1" stopColor={art.sky} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Path d={painted[i]!.under} fill={`url(#${id}${i})`} opacity={strength} />
            <Path d={painted[i]!.over} fill={`url(#${id}${i})`} opacity={strength * 0.5} />
            <Path d={painted[i]!.ink} fill={art.ink} opacity={i === 1 ? 1 : 0.75} />
          </Svg>
        </Animated.View>
      ))}
      {across < width ? (
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id={`${id}ends`}>
              <Stop offset="0" stopColor={under} />
              <Stop offset="0.14" stopColor={under} stopOpacity={0} />
              <Stop offset="0.86" stopColor={under} stopOpacity={0} />
              <Stop offset="1" stopColor={under} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#${id}ends)`} />
        </Svg>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  sea: { marginHorizontal: -MARGIN, overflow: "hidden" },
  strip: { position: "absolute", top: 0, left: "50%" },
});
