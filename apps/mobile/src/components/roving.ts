/** Keys inside a group: one stop for the Tab key, and the arrows to move. Browsers only. */
import { kitWords } from "@clearing/content/kit";
import { addDays, daysBetween, weekdayOf } from "@clearing/core";
import type { DateKey } from "@clearing/core";
import { useLayoutEffect, useRef } from "react";
import { Platform } from "react-native";
import type { ViewInstance } from "react-native";
import { hearOnce } from "./focus";
import { meantToPress } from "./steady";

const itemsIn = (group: ViewInstance | null) => [
  ...((group as unknown as HTMLElement | null)?.querySelectorAll<HTMLElement>(
    "[role=radio], [role=tab], [role=checkbox]",
  ) ?? []),
];
const roleOf = (e: HTMLElement) => e.getAttribute("role");
const isOn = (e: HTMLElement) =>
  e.getAttribute("aria-checked") === "true" || e.getAttribute("aria-selected") === "true";
const canUse = (e: HTMLElement) =>
  e.getAttribute("aria-disabled") !== "true" && e.getClientRects().length > 0;

/** The press of an arrow key. It is never the second half of a double tap. */
function pick(e: HTMLElement) {
  meantToPress();
  e.click();
}

/** Tab comes in at one of them and goes out from it. */
const stopAt = (items: HTMLElement[], way: HTMLElement | undefined) =>
  items.forEach((e) => (e.tabIndex = e === way ? 0 : -1));

/**
 * `onKey` gets the key, the items and the one in use. It answers with the one to go to, or with
 * nothing if the key means nothing here. The arrows would also scroll the page.
 */
function useKeys(
  onKey: (key: string, items: HTMLElement[], at: number) => HTMLElement | null | undefined,
) {
  const group = useRef<ViewInstance>(null);
  const latest = useRef(onKey);
  useLayoutEffect(() => {
    latest.current = onKey;
  });
  useLayoutEffect(() => {
    const element = group.current as unknown as HTMLElement | null;
    if (Platform.OS !== "web" || !element) return;
    const press = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
      const items = itemsIn(group.current);
      const at = items.indexOf(e.target as HTMLElement);
      const to = at < 0 ? undefined : latest.current(e.key, items, at);
      if (to === undefined) return;
      e.preventDefault();
      if (!to) return;
      stopAt(items, to);
      to.focus();
    };
    element.addEventListener("keydown", press);
    return () => element.removeEventListener("keydown", press);
  }, []);
  return group;
}

const STEPS: Record<string, number> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

/**
 * For a group of answers, or of tabs. Give what comes back to the group as its ref. Everything in
 * it with the role "radio", "checkbox" or "tab" takes part.
 *
 *   const group = useGroupKeys();
 *   <View ref={group} accessibilityRole="radiogroup" accessibilityLabel={label}>
 *
 * The Tab key stops once, and the arrows, Home and End go from one to the next. Where one answer is
 * picked they pick it as they go, as in any browser. So picking may never do more than pick: it
 * doesn't turn the page, close the panel or save for good. Where any number can be on, the arrows
 * move and the space bar ticks. Along tabs they move, and Enter or the space bar opens one.
 *
 * A name that the title of the page says already isn't read again: see hearOnce.
 */
export function useGroupKeys() {
  const group = useKeys((key, all, at) => {
    const items = all.filter(canUse);
    const here = all[at]!;
    if (key === " " && roleOf(here) === "tab") {
      pick(here);
      return null;
    }
    const by = STEPS[key];
    const to =
      key === "Home"
        ? items[0]
        : key === "End"
          ? items.at(-1)
          : by && items[(items.indexOf(here) + by + items.length) % items.length];
    if (to && roleOf(to) === "radio" && !isOn(to)) pick(to);
    return to || undefined;
  });
  // Every time it is drawn, because another one can be picked or turned off.
  useLayoutEffect(() => {
    if (Platform.OS !== "web") return;
    const items = itemsIn(group.current);
    // The page can still be on its way in, and then nothing in it has a size yet.
    const usable = items.some(canUse) ? items.filter(canUse) : items;
    const inUse = usable.find((e) => e === document.activeElement);
    // Where any number can be on, they come back to the one they were at.
    const last = usable.find((e) => roleOf(e) === "checkbox" && e.tabIndex === 0);
    stopAt(items, inUse ?? last ?? usable.find(isOn) ?? usable[0]);
    hearOnce(group.current, kitWords.answers);
  });
  return group;
}

/** How far each key goes in a month, from a given weekday (0 is Sunday). */
const DAYS: Record<string, (weekday: number) => number> = {
  ArrowLeft: () => -1,
  ArrowRight: () => 1,
  ArrowUp: () => -7,
  ArrowDown: () => 7,
  Home: (weekday) => -weekday,
  End: (weekday) => 6 - weekday,
  PageUp: () => -28,
  PageDown: () => 28,
};

/**
 * The same for a month of days: across for a day, up and down for a week, Home and End for the
 * ends of the week, Page Up and Page Down for four weeks. It turns the month when it has to. The
 * day they come to is picked, as in any group with one answer.
 */
export function useDayKeys({
  first,
  value,
  can,
  pick,
  turnTo,
}: {
  /** The first of the month on show. Its days are the items, in order. */
  first: DateKey;
  value: DateKey | null;
  can: (day: DateKey) => boolean;
  pick: (day: DateKey) => void;
  turnTo: (day: DateKey) => void;
}) {
  /** A day in the month that is coming up. */
  const wanted = useRef<DateKey | null>(null);
  const group = useKeys((key, items, at) => {
    const from = addDays(first, at);
    const by = DAYS[key]?.(weekdayOf(from));
    if (by === undefined) return undefined;
    // The days at the end of what can be picked: as far as it goes.
    const step = Math.sign(by);
    let day = addDays(from, by);
    while (day !== from && !can(day)) day = addDays(day, -step);
    if (day !== from) pick(day);
    const to = items[at + daysBetween(from, day)];
    if (to) return to;
    wanted.current = day;
    turnTo(day);
    return null;
  });
  useLayoutEffect(() => {
    if (Platform.OS !== "web") return;
    const items = itemsIn(group.current);
    const dayAt = (i: number) => addDays(first, i);
    const coming = items.find((_, i) => dayAt(i) === wanted.current);
    const inUse = items.find((e) => e === document.activeElement);
    const picked = items.find((_, i) => dayAt(i) === value);
    stopAt(items, coming ?? inUse ?? picked ?? items.find(canUse) ?? items[0]);
    if (coming) {
      wanted.current = null;
      coming.focus();
    }
  });
  return group;
}
