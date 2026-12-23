import { useCallback, useRef, useState } from "react";
import { now } from "@/services/clock";

/** The second half of a double tap lands within this. A guess, on the slow side. */
const DOUBLE_TAP_MS = 450;

/**
 * Shaky hands tap twice, and by the second tap there is something else under the finger: "Next"
 * has become "No, thank you", and a thing in a list has become the button that gives it away. A
 * tap that comes right after a move is let go, and so is one right after the page has opened.
 */
export function useSteady() {
  const [opened] = useState(now);
  const movedAt = useRef(opened);
  return useCallback((move: () => void) => {
    // Measured both ways, so a clock that is set back can't hold the buttons.
    if (Math.abs(now() - movedAt.current) < DOUBLE_TAP_MS) return;
    movedAt.current = now();
    move();
  }, []);
}
export type Steady = ReturnType<typeof useSteady>;
