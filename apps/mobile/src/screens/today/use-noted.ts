import { noteShown } from "@clearing/core";
import type { TodayPlan } from "@clearing/core";
import { useIsFocused } from "expo-router";
import { useEffect, useRef } from "react";
import { commit, store } from "@/data";
import { now } from "@/services/clock";
import { askToKeep } from "@/services/keep-storage";

/**
 * Notes what Today has held out, so that what nobody takes up steps back by itself. Where a browser
 * may clear what they wrote, it is asked not to, on the day that Today says so.
 */
export function useNoted({ primary, more }: TodayPlan) {
  const inFront = useIsFocused();
  const latest = useRef([primary, ...more]);
  useEffect(() => {
    latest.current = [primary, ...more];
  });
  const shown = [primary, ...more].map((a) => `${a.kind} ${"route" in a ? a.route : ""}`).join();
  useEffect(() => {
    if (!inFront) return;
    const changes = noteShown(store.getData(), latest.current, now());
    if (changes.length) void commit(changes);
    if (latest.current.some((a) => a.kind === "backup")) void askToKeep();
  }, [inFront, shown]);
}
