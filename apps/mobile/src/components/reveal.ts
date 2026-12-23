import { createContext, useCallback, useContext, useEffect, useRef } from "react";
import type { RefObject } from "react";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import type { ScrollViewInstance, ViewInstance } from "react-native";
import { space, useTheme } from "@/theme";

/** Inside a <Screen>, scrolls far enough to show something, and no further. */
export const Reveal = createContext<((node: ViewInstance) => void) | null>(null);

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

/** For <Screen>: what `Reveal` gives to the things inside it. */
export function useRevealIn(scroller: RefObject<ScrollViewInstance | null>) {
  const { calm } = useTheme();
  const scrolled = useRef(0);
  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrolled.current = e.nativeEvent.contentOffset.y;
  }, []);
  const reveal = useCallback(
    (node: ViewInstance) =>
      node.measureInWindow((_x, top, _width, height) =>
        scroller.current?.measureInWindow((_vx, viewTop, _vw, viewHeight) => {
          const hidden = top + height + space.l - (viewTop + viewHeight);
          // Its first line stays in sight, however tall the rest of it is.
          const by = Math.min(hidden, top - viewTop - space.s);
          if (by > 0) scroller.current?.scrollTo({ y: scrolled.current + by, animated: !calm });
        }),
      ),
    [calm, scroller],
  );
  return { reveal, onScroll };
}
