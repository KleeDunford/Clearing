import { useCallback, useRef } from "react";

/** Longer than the gap in a shaky double tap, shorter than anyone's next real one. */
const REST = 450;

export type Steady = (action: () => void) => void;

/**
 * Shaky hands tap twice. By the second tap, something else is under the finger, so a
 * tap that comes right after another is let go.
 */
export function useSteady(): Steady {
  const resting = useRef(false);
  return useCallback((action: () => void) => {
    if (resting.current) return;
    resting.current = true;
    setTimeout(() => (resting.current = false), REST);
    action();
  }, []);
}
