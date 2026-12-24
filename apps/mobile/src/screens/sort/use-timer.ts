import { sortedFor } from "@clearing/core";
import type { Ms, SortTimer } from "@clearing/core";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { say } from "@/components";
import { now } from "@/services/clock";
import { chime, readyChime } from "@/services/chime";

const LOOK_EVERY = 5_000;

/** Time sorted so far, looked at again every few seconds and when the phone comes out of a pocket. */
export function useSorted(timer: SortTimer): Ms {
  const [at, setAt] = useState(now);
  const running = timer.startedAt !== null;
  useEffect(() => {
    if (!running) return;
    const look = () => setAt(now());
    const every = setInterval(look, LOOK_EVERY);
    const sub = AppState.addEventListener("change", (s) => s === "active" && look());
    return () => {
      clearInterval(every);
      sub.remove();
    };
  }, [running]);
  return sortedFor(timer, at);
}

/**
 * Once for each, as the time they picked goes by, and an hour: a soft sign from the phone, and the
 * words said aloud. Their eyes and hands are on the pile. Coming back to a sort that is past its time
 * is no news.
 */
export function useTimeUp(notice: string | null, words: string) {
  const before = useRef(notice);
  useEffect(readyChime, []);
  useEffect(() => {
    if (notice && notice !== before.current) {
      chime();
      say(words);
    }
    before.current = notice;
  }, [notice, words]);
}

const TAG = "sorting";

/**
 * Keeps the screen on while they sort, so nobody has to unlock a phone with full hands. A browser
 * lets go whenever its tab is hidden, so it is asked again on return. Where it can't be done, the
 * screen goes dark as usual and the timer is still right.
 */
export function useScreenOn(on: boolean) {
  useEffect(() => {
    if (!on) return;
    let wanted = true;
    const release = () => deactivateKeepAwake(TAG).catch(() => {});
    const ask = () =>
      activateKeepAwakeAsync(TAG).then(
        () => (wanted ? undefined : release()),
        () => {},
      );
    void ask();
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") void ask();
    });
    return () => {
      wanted = false;
      sub.remove();
      void release();
    };
  }, [on]);
}
