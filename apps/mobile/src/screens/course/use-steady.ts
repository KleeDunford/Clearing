import { useCallback, useRef } from "react";

/** Longer than the gap in a shaky double tap, shorter than anyone's next real one. */
const REST = 450;

/**
 * Shaky hands tap twice. By the second tap, the button under the finger is the next card's, so a
 * tap that comes right after another is let go.
 */
export function useSteady() {
  const resting = useRef(false);
  return useCallback((action: () => void) => {
    if (resting.current) return;
    resting.current = true;
    setTimeout(() => (resting.current = false), REST);
    action();
  }, []);
}
