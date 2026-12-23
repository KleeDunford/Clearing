import { useSyncExternalStore } from "react";
import { AccessibilityInfo } from "react-native";
export { useColorScheme } from "react-native";

// One listener for the whole app: every <T> asks, and a screen can hold a hundred of them.
let reduced = false;
const listeners = new Set<() => void>();
const set = (on: boolean) => {
  if (on === reduced) return;
  reduced = on;
  listeners.forEach((listener) => listener());
};
let watching = false;

function subscribe(listener: () => void) {
  if (!watching) {
    watching = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(set);
    AccessibilityInfo.addEventListener("reduceMotionChanged", set);
  }
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** True when the phone or browser asks for less movement. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => reduced,
    () => false,
  );
}
