import { useId, useState } from "react";
import { StyleSheet, View } from "react-native";
import type { LayoutChangeEvent } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { space, useRoom, useTheme } from "@/theme";

/**
 * As much of the window as buttons may take from what is being asked. Large text makes the window
 * smaller by its own measure: then there is less to read over the buttons, and they give way sooner.
 */
const SHARE = 1 / 3;
/** The space around the buttons. */
const AROUND = space.m + space.l;

/**
 * Whether the buttons can stay in place at the bottom. On its side, or with large text, a phone has
 * no room for that: they would cover the question. Then they come after it and scroll with it.
 */
export function useFoot(step?: string) {
  const { height } = useRoom();
  const { textScale } = useTheme();
  const [at, setAt] = useState({ step, height, foot: 0, stays: true });
  const fits = (foot: number) => foot + AROUND <= height * SHARE;
  if (at.step !== step || at.height !== height)
    setAt({ step, height, foot: at.step === step ? at.foot : 0, stays: fits(at.foot) });
  const onLayout = (e: LayoutChangeEvent) => {
    const foot = e.nativeEvent.layout.height;
    // A sentence that comes up over a button must not send the buttons somewhere else.
    const sentence = at.foot > 0 && at.stays ? 60 * textScale : 0;
    setAt({ step, height, foot, stays: fits(foot - sentence) });
  };
  return { stays: at.stays, onLayout };
}

/** The page fading out at the bottom of a list, where there is more of it to scroll to. */
export function Fade() {
  const { color } = useTheme();
  const id = useId().replace(/\W/g, "");
  return (
    <View style={styles.fade} aria-hidden>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color.page} stopOpacity={0} />
            <Stop offset="1" stopColor={color.page} stopOpacity={0.96} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  fade: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 44,
    pointerEvents: "none",
  },
});
