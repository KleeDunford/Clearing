import { useCallback, useRef } from "react";
import { now } from "@/services/clock";

/** The second half of a double tap lands within this. A guess, on the slow side. */
const DOUBLE_TAP_MS = 450;

/**
 * Shaky hands tap twice, and by the second tap the button under the finger belongs to the next
 * step: it would answer a question nobody has read, or close the ending before it is seen. A tap
 * that comes right after a move is let go.
 */
export function useSteady() {
  const movedAt = useRef(0);
  return useCallback((move: () => void) => {
    // Measured both ways, so a clock that is set back can't hold the buttons.
    if (Math.abs(now() - movedAt.current) < DOUBLE_TAP_MS) return;
    movedAt.current = now();
    move();
  }, []);
}
export type Steady = ReturnType<typeof useSteady>;
