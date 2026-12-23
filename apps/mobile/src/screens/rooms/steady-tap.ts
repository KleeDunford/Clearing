import { useRef } from "react";
import { now } from "@/services/clock";

/** The second half of a double tap lands within this. A guess, on the slow side. */
const DOUBLE_TAP_MS = 500;

/**
 * For a button that becomes another button in the same place: the next step of a flow, or what lies
 * under a sheet that closes. With shaky hands a double tap is common, and its second half would
 * press something nobody has read. `steady` runs one action and lets the next few taps go by;
 * `hold` starts the same short wait when something else moves.
 */
export function useSteadyTap() {
  const changedAt = useRef(0);
  const hold = () => {
    changedAt.current = now();
  };
  const steady = (go: () => void) => {
    // Below 0, the device's clock was set back. That must not leave the button dead.
    const since = now() - changedAt.current;
    if (since >= 0 && since <= DOUBLE_TAP_MS) return;
    hold();
    go();
  };
  return { steady, hold };
}
