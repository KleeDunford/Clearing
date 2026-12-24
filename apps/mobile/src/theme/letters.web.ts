import { useSyncExternalStore } from "react";

/** As far as words grow with the phone or the browser. Settings here can add to it. */
export const MOST = 1.6;

/** Plain text in a browser that nobody has changed, and in an iPhone's own font. */
const USUAL = 16;
const USUAL_APPLE = 17;

/**
 * The app gives its letters a size of its own, so a browser leaves them as they are even for
 * someone who has asked it for larger ones. This reads what they asked for:
 *
 * - on an iPhone or iPad, Settings > Accessibility > Larger Text, which a page can see in one font;
 * - in other browsers, their own setting for the size of text.
 *
 * Zooming needs nothing: that makes the whole page larger.
 */
function read(): number {
  if (typeof document === "undefined" || !document.body) return 1;
  const apple =
    navigator.maxTouchPoints > 1 &&
    typeof CSS !== "undefined" &&
    CSS.supports("font", "-apple-system-body");
  const letter = document.createElement("span");
  Object.assign(letter.style, { position: "absolute", visibility: "hidden", fontSize: "medium" });
  if (apple) letter.style.font = "-apple-system-body";
  document.body.append(letter);
  const size = parseFloat(getComputedStyle(letter).fontSize);
  letter.remove();
  const times = size / (apple ? USUAL_APPLE : USUAL);
  return times > 1 ? Math.min(Math.round(times * 100) / 100, MOST) : 1;
}

let now: number | null = null;
const get = () => (now ??= read());

/** Someone who changes it goes to the settings and comes back. One listener for every <T>. */
const listeners = new Set<() => void>();
const look = () => {
  const next = read();
  if (next === now) return;
  now = next;
  listeners.forEach((listener) => listener());
};
let watching = false;
function subscribe(listener: () => void) {
  if (!watching) {
    watching = true;
    document.addEventListener("visibilitychange", look);
    window.addEventListener("focus", look);
  }
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const useLetters = () => useSyncExternalStore(subscribe, get, () => 1);
