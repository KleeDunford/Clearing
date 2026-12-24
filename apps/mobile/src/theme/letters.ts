/**
 * How much larger than usual this person has asked for words, outside the app. An iPhone and an
 * Android phone need nothing here: they make every <T> larger by themselves, up to `MOST` times.
 * Browsers do need it: see letters.web.ts.
 */
export const useLetters = (): number => 1;

/** As far as words grow with the phone or the browser. Settings here can add to it. */
export const MOST = 1.6;
