/** Hooks every screen uses to read and write data. */
import { journalDateFor } from "@clearing/core";
import type { Data, DateKey, Ms } from "@clearing/core";
import { useEffect, useState, useSyncExternalStore } from "react";
import { AppState } from "react-native";
import { now, onClockShift } from "@/services/clock";
import { store } from "./store";

export { useDraft, useIsLeft } from "./draft";
export type { PageDraft } from "./draft";
export { useKept } from "./kept";
export { store } from "./store";

const getData = () => store.getState().data;

/** All data. Fine for every screen here: the whole database is small and in memory. */
export function useData(): Data {
  return useSyncExternalStore(store.subscribe, getData, getData);
}

export function useStoreState() {
  return useSyncExternalStore(store.subscribe, store.getState, store.getState);
}

/** Apply changes from a core rule: `commit(saveReflection(store.getData(), draft, now()))`. */
export const commit = store.commit;

/** The current time, refreshed every minute, when the app comes back to the front, and after a jump. */
export function useNow(): Ms {
  const [value, setValue] = useState(now);
  useEffect(() => {
    const tick = () => setValue(now());
    const timer = setInterval(tick, 60_000);
    const sub = AppState.addEventListener("change", (s) => s === "active" && tick());
    const jumps = onClockShift(tick);
    return () => {
      clearInterval(timer);
      sub.remove();
      jumps();
    };
  }, []);
  return value;
}

/** Today's journal date (4 am turnover). */
export function useToday(): DateKey {
  return journalDateFor(useNow());
}
