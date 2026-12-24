/**
 * Where a screen reader is put on a phone. (Browsers, where the keyboard goes along with it:
 * focus.web.ts.) A phone looks after more by itself: a control that is turned off can still be
 * read, and when one goes away the phone moves to something near it.
 */
import { AccessibilityInfo } from "react-native";
import type { TextInputInstance, TextInstance, ViewInstance } from "react-native";

/** Anything on the screen that can be moved to. */
export type Spot = ViewInstance | TextInstance | TextInputInstance;

/** Long enough for a page to slide in. Phones ignore a move made on the way. A guess. */
export const PAGE_WAIT = 650;

export function focusOn(spot: Spot | null) {
  if (spot) AccessibilityInfo.sendAccessibilityEvent(spot as ViewInstance, "focus");
}

/** Whether they have done anything yet. A page that is just opening is left as it is. */
export const hasActed = () => false;

/** Whether this is the control in use. A phone doesn't say, but the last press does. */
export const holdsFocus = (_spot: Spot | null, pressedLast: boolean) => pressedLast;

/** Whether focus has fallen off the page. */
export const isLost = () => true;

/** Whether they are in a box to write in, such as one that opened with the page. */
export const isWriting = () => false;

/** Asked before a control goes. The answer says, once it has gone, what is nearest. */
export const besides =
  (_spot: Spot | null): ((title: Spot | null) => Spot | null) =>
  () =>
    null;

/** The headings over a control, before it goes. Afterwards: the last one that is still there. */
export const headingOver =
  (_spot: Spot | null): (() => Spot | null) =>
  () =>
    null;

/** What a control is called, and the one called that when the page has been drawn again. */
export const nameOf = (_spot: Spot | null) => "";
export const findAgain = (_name: string, _near: Spot | null): Spot | null => null;

/** The first of these as they are read, and what it says. */
export const firstOf = (spots: Spot[]): Spot | null => spots[0] ?? null;
export const wordsOf = (_spot: Spot | null) => "";

/** Browsers read out how deep a heading lies. */
export const setLevel = (_spot: Spot, _level: number) => {};

/** A browser reads a question twice when it is both a line on the page and the name of its answers. */
export const hearOnce = (_spot: Spot | null, _instead: string | null, _asked?: string) => {};

/** A browser says what the panel that has opened is called. */
export const nameDialog = (_title: Spot | null) => {};

/** What a browser calls the page, in its tab and its history. */
export const setPageTitle = (_title: string) => {};

/** The colour of the ring round a title that has focus. */
export const setRing = (_color: string) => {};
