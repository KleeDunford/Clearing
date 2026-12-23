import { createContext, useContext, useEffect, useRef } from "react";
import type { ViewInstance } from "react-native";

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
