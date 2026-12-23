import type { DateKey } from "@clearing/core";

/**
 * The day that was deleted a moment ago, for the page they come back to. It is said there once. It
 * was in the address of that page before, which could be opened again when nothing had been deleted.
 */
let removed: DateKey | null = null;

export const noteRemoved = (date: DateKey) => {
  removed = date;
};
export const takeRemoved = () => {
  const date = removed;
  removed = null;
  return date;
};
