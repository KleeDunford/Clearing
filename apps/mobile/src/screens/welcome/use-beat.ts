import { useCallback, useEffect, useRef } from "react";

/** Long enough to see the answer land before the next question comes. */
const BEAT = 380;

/** Goes on by itself after a quick answer. Another tap in the meantime starts the wait again. */
export function useBeat() {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const stop = useCallback(() => clearTimeout(timer.current), []);
  useEffect(() => stop, [stop]);
  const after = useCallback(
    (go: () => void) => {
      stop();
      timer.current = setTimeout(go, BEAT);
    },
    [stop],
  );
  return { after, stop };
}
