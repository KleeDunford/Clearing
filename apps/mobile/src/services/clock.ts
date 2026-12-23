/**
 * The app's only clock. Screens and services call `now()`, never Date.now(), so a walkthrough can
 * move days forward: in a browser, `localStorage["clearing:clock-offset"]` (milliseconds) shifts it.
 * Only development and preview builds read the offset.
 */
import type { Ms } from "@clearing/core";
import { Platform } from "react-native";

const OFFSET_KEY = "clearing:clock-offset";
export const CLOCK_CAN_SHIFT = __DEV__ || process.env.EXPO_PUBLIC_PREVIEW === "1";

let offset = readOffset();

function readOffset(): number {
  if (!CLOCK_CAN_SHIFT || Platform.OS !== "web") return 0;
  try {
    return Number(globalThis.localStorage?.getItem(OFFSET_KEY)) || 0;
  } catch {
    return 0;
  }
}

export function now(): Ms {
  return Date.now() + offset;
}

const listeners = new Set<() => void>();
/** Preview only: called right after a jump, so that no screen shows the old time until its next tick. */
export function onClockShift(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Preview only: jump the app's clock. */
export function shiftClock(ms: number) {
  if (!CLOCK_CAN_SHIFT) return;
  offset += ms;
  try {
    globalThis.localStorage?.setItem(OFFSET_KEY, String(offset));
  } catch {
    // No storage in this browser: the shift lasts until reload.
  }
  listeners.forEach((listener) => listener());
}

/** Preview only: back to the real time. */
export const resetClock = () => shiftClock(-offset);
/** How far the app's clock has been moved. Always 0 outside a preview. */
export const clockShift = () => offset;
