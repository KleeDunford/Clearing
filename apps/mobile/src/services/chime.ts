/**
 * The end of a sort's time, on a phone: two soft buzzes. A phone lying next to a pile is easy to
 * miss, so the screen says it too and a screen reader reads it out. A sound would need expo-audio,
 * which isn't in the app. (Browsers: chime.web.ts.)
 */
import { tap } from "./haptics";

const APART = 450;

export function chime() {
  tap("done");
  setTimeout(() => tap("done"), APART);
}

/** Browsers have something to get ready. */
export const readyChime = () => {};
