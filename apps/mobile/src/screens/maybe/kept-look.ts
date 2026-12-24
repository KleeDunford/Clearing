import { canAskOn, keepMaybeLook, maybeDayFor, maybeLookAt } from "@clearing/core";
import type { DateKey, MaybeBox, MaybeLook } from "@clearing/core";
import { useEffect, useRef, useState } from "react";
import { AppState, Platform } from "react-native";
import { commit, store } from "@/data";
import { now } from "@/services/clock";

/** Long enough to be between two words, short enough that a dead battery loses none of them. */
const PAUSE = 400;

/**
 * What they have said about a box so far. An answer is kept on the device as it is given, and words as
 * they stop typing, so a reload, a call or a week away brings them back to the same step with all of
 * it still there.
 */
export function useKeptLook(box: MaybeBox, today: DateKey) {
  const [look, setLook] = useState<MaybeLook>(() => {
    const until = maybeDayFor(store.getData(), today);
    const kept = maybeLookAt(store.getData(), box.id);
    if (kept) {
      const { plan } = kept;
      return {
        ...kept,
        until: canAskOn(kept.until, today) ? kept.until : until,
        // Picked on an earlier day and never saved: a box can't leave yesterday.
        plan: plan && plan.when < today ? { ...plan, when: today } : plan,
      };
    }
    return { step: "needed", needed: null, next: null, until, note: box.note };
  });
  const latest = useRef({ look, changed: false, keeps: true });
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const [keep] = useState(() => () => {
    clearTimeout(timer.current);
    const { look: said, changed, keeps } = latest.current;
    if (!changed || !keeps) return;
    latest.current.changed = false;
    void commit(keepMaybeLook(store.getData(), box.id, said, now()));
  });
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => state !== "active" && keep());
    if (Platform.OS === "web") window.addEventListener("pagehide", keep);
    return () => {
      sub.remove();
      if (Platform.OS === "web") window.removeEventListener("pagehide", keep);
      keep();
    };
  }, [keep]);

  return {
    look,
    edit: (patch: Partial<MaybeLook>) => {
      const next = { ...latest.current.look, ...patch };
      latest.current = { ...latest.current, look: next, changed: true };
      setLook(next);
      clearTimeout(timer.current);
      if ("note" in patch) timer.current = setTimeout(keep, PAUSE);
      else keep();
    },
    /** Nothing to go on with any more: it is saved, or they don't want it. */
    stopKeeping: () => {
      latest.current = { ...latest.current, changed: false, keeps: false };
    },
    /** Whether anything was changed since it was last kept or saved. */
    hasChanged: () => latest.current.changed,
  };
}
