import { useCallback, useEffect, useRef } from "react";

/** Longer than the gap in a shaky double tap, shorter than anyone's next real one. */
const REST = 450;

/**
 * Shaky hands tap twice, and by the second tap another button may be under the finger. For one that
 * can't be undone, or that would skip what was said: a tap right after it appeared does nothing.
 */
export function useSteady(shown = true) {
  const settled = useRef(false);
  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(() => (settled.current = true), REST);
    return () => {
      clearTimeout(timer);
      settled.current = false;
    };
  }, [shown]);
  return useCallback((action: () => void) => {
    if (settled.current) action();
  }, []);
}
