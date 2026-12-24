import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useState,
} from "react";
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

/** Tells the page that something in it must be seen whole: see useInSight. */
export const InSight = createContext<(() => () => void) | null>(null);

/**
 * For what a page is about, and is pressed: a glass. The buttons don't stay in place over any of it.
 * Where all of it doesn't fit over them, they come after it.
 */
export function useInSight() {
  const tell = useContext(InSight);
  useLayoutEffect(() => tell?.(), [tell]);
}

/**
 * Whether the buttons can stay in place at the bottom. On its side, or with large text, a phone has
 * no room for that: they would cover the question. Then they come after it and scroll with it.
 *
 * `room` is the height that the page and its buttons have together.
 */
export function useFoot(step?: string, room = Infinity) {
  const { height } = useRoom();
  const { textScale } = useTheme();
  const [at, setAt] = useState({ step, height, foot: 0, all: 0, stays: true, fresh: true });
  const [asked, setAsked] = useState(0);
  /** Whether the buttons went after the page, on this step. They stay there: it would jump. */
  const [after, setAfter] = useState(false);
  const fits = (foot: number) => foot + AROUND <= height * SHARE;
  if (at.step !== step || at.height !== height) {
    // What was measured last still holds, unless it is measured again: nobody says that it didn't.
    setAt({ ...at, step, height, stays: fits(at.foot), fresh: true });
    setAfter(false);
  }
  const over = asked > 0 && at.stays && at.foot > 0 && at.all + at.foot + AROUND > room + space.s;
  useEffect(() => {
    if (!over) return;
    const settled = setTimeout(() => setAfter(true), 50);
    return () => clearTimeout(settled);
  }, [over, step, height]);
  const onLayout = (e: LayoutChangeEvent) => {
    const foot = e.nativeEvent.layout.height;
    setAt((last) => {
      // A sentence that comes up over a button must not send the buttons somewhere else.
      const sentence = !last.fresh && last.stays ? 60 * textScale : 0;
      return { ...last, step, height, foot, stays: fits(foot - sentence), fresh: false };
    });
  };
  /** The page is this tall, without the buttons as long as they stay in place. */
  const onContent = (all: number) => setAt((last) => (last.all === all ? last : { ...last, all }));
  const inSight = useCallback(() => {
    setAsked((n) => n + 1);
    return () => setAsked((n) => n - 1);
  }, []);
  return { stays: at.stays && !after, onLayout, onContent, inSight };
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
