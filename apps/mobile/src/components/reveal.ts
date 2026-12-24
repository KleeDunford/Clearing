import { createContext, useCallback, useContext, useEffect, useRef } from "react";
import type { RefObject } from "react";
import type {
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollViewInstance,
  ViewInstance,
} from "react-native";
import { space, useTheme } from "@/theme";

/**
 * Inside a <Screen>, scrolls far enough to show something, and no further. `up` is for something
 * whose top may have gone above the screen.
 */
type Show = (node: ViewInstance, up?: boolean) => void;
export const Reveal = createContext<Show | null>(null);

/**
 * A ref for something that opens on a press. When it opens below the bottom of the screen the
 * screen scrolls to it. Otherwise the press looks as if it did nothing.
 */
export function useReveal(open: boolean) {
  const reveal = useContext(Reveal);
  const node = useRef<ViewInstance>(null);
  // Open already when the screen came up: leave the screen at its top.
  const was = useRef(open);
  useEffect(() => {
    if (open && !was.current && node.current) reveal?.(node.current);
    was.current = open;
  }, [open, reveal]);
  return node;
}

/**
 * A ref for a card that says something else after a press on it. `presses` counts those. With large
 * text its top may be above the screen by then, and the new words would go unseen.
 */
export function useInSight(presses: number) {
  const reveal = useContext(Reveal);
  const node = useRef<ViewInstance>(null);
  useEffect(() => {
    if (node.current) reveal?.(node.current, true);
  }, [presses, reveal]);
  return node;
}

/** For <Screen>: what `Reveal` gives to the things inside it. */
export function useRevealIn(scroller: RefObject<ScrollViewInstance | null>) {
  const { calm } = useTheme();
  const scrolled = useRef(0);
  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrolled.current = e.nativeEvent.contentOffset.y;
  }, []);
  const reveal = useCallback<Show>(
    (node, up) =>
      node.measureInWindow((_x, top, _width, height) =>
        scroller.current?.measureInWindow((_vx, viewTop, _vw, viewHeight) => {
          const hidden = top + height + space.l - (viewTop + viewHeight);
          const over = top - viewTop - space.s;
          // Its first line stays in sight, however tall the rest of it is.
          const by = up ? Math.min(0, over) : Math.max(0, Math.min(hidden, over));
          if (by) scroller.current?.scrollTo({ y: scrolled.current + by, animated: !calm });
        }),
      ),
    [calm, scroller],
  );
  return { reveal, onScroll };
}
