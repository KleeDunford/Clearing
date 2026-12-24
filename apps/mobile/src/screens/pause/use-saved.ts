import { useEffect, useRef } from "react";
import { AppState } from "react-native";

const TYPING_MS = 700;

/**
 * Saves what they write while they write it: when `what` has been still for a moment, and at once
 * when the page or the app goes away. Then no button is needed for it.
 */
export function useSaved(save: () => void, what: string) {
  const latest = useRef(save);
  useEffect(() => {
    latest.current = save;
  });
  useEffect(() => {
    const timer = setTimeout(() => latest.current(), TYPING_MS);
    return () => clearTimeout(timer);
  }, [what]);
  useEffect(() => {
    const sub = AppState.addEventListener(
      "change",
      (state) => state !== "active" && latest.current(),
    );
    return () => {
      sub.remove();
      latest.current();
    };
  }, []);
}
