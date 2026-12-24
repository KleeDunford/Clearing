/**
 * For words that belong to something already saved, so there is nothing left to press: they are kept
 * as somebody stops typing, and when the page goes away, the tab is closed or the app is put aside.
 * For a page that isn't saved yet, use useDraft. What comes back keeps them now: for a button that
 * leads away, when the next page shows them.
 *
 *   useKept(note, (words) => void commit(rateRoom(store.getData(), id, use, words, now())));
 */
import { useCallback, useEffect, useRef } from "react";
import { AppState, Platform } from "react-native";

const PAUSE = 400;

export function useKept<T>(value: T, save: (value: T) => void): () => void {
  const latest = useRef({ value, save, kept: value });
  useEffect(() => {
    Object.assign(latest.current, { value, save });
  });
  const keep = useCallback(() => {
    const { value: now, kept, save: keepIt } = latest.current;
    if (now === kept) return;
    latest.current.kept = now;
    keepIt(now);
  }, []);
  useEffect(() => {
    const timer = setTimeout(keep, PAUSE);
    return () => clearTimeout(timer);
  }, [value, keep]);
  useEffect(() => {
    const away = AppState.addEventListener("change", (state) => state !== "active" && keep());
    if (Platform.OS === "web") window.addEventListener("pagehide", keep);
    return () => {
      away.remove();
      if (Platform.OS === "web") window.removeEventListener("pagehide", keep);
      keep();
    };
  }, [keep]);
  return keep;
}
