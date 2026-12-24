import { useLayoutEffect, useState } from "react";

/** The second half of a double tap lands within this. A guess, on the slow side. */
let doubleTapMs = 450;
let pressedAt = -Infinity;
let changedAt = -Infinity;

/** Says that something on the screen has just changed places, so what is under a finger may be new. */
export function changed() {
  changedAt = performance.now();
}

/** The same for a page, a step or a panel: tell it what is showing. */
export function useChanged(showing: unknown) {
  useLayoutEffect(changed, [showing]);
}

/** When this button came up. A button that wasn't there for the first tap wasn't meant by the second. */
export function useShownAt() {
  return useState(() => performance.now())[0];
}

/**
 * Shaky hands tap twice, and by the second tap the button under the finger can be another one: it
 * would answer a question nobody has read, or give something away. The second half of a double tap
 * is let go when anything has changed since the first. <Tap> asks this for every button in the app.
 */
export function isDoubleTap(shownAt = -Infinity) {
  const time = performance.now();
  const second = time - pressedAt < doubleTapMs;
  if (second && Math.max(shownAt, changedAt) >= pressedAt) return true;
  pressedAt = time;
  return false;
}

/** The next press is meant, however soon it comes: an arrow key goes from answer to answer. */
export function meantToPress() {
  pressedAt = -Infinity;
}

/** For tests, which press faster than any hand. */
export function setDoubleTap(ms: number) {
  doubleTapMs = ms;
  pressedAt = changedAt = -Infinity;
}
