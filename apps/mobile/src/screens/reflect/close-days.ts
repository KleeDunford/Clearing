import { closeLookBacks } from "@clearing/core";
import type { DateKey } from "@clearing/core";
import { useEffect } from "react";
import { commit, store, useToday } from "@/data";
import { now } from "@/services/clock";

/** The day somebody is writing about in this tab. It can turn 4 am while they are at it. */
let writing: DateKey | null = null;

export function holdOpen(date: DateKey) {
  writing = date;
  return () => {
    if (writing === date) writing = null;
  };
}

/** Saves what was left unfinished on days that have closed (core's rule, safe to run any time). */
export const closeDays = () => void commit(closeLookBacks(store.getData(), now(), writing));

/** Does that when the app opens, and whenever the day turns over. Used once, in the app's layout. */
export function CloseDays() {
  const today = useToday();
  useEffect(() => closeDays(), [today]);
  return null;
}
