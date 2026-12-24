/** Focus in a browser: the keyboard, and with it a screen reader. (Phones: focus.ts.) */
import type { Spot } from "./focus";
import { spoken } from "./spoken";

export type { Spot } from "./focus";

/** A page is there at once. The wait is for the press that opened it to be over. */
export const PAGE_WAIT = 120;

const asElement = (spot: Spot | null | undefined) =>
  (spot ?? null) as unknown as HTMLElement | null;
const asSpot = (element: Element | null | undefined) => (element ?? null) as unknown as Spot | null;

/** The page or the panel something is in. */
const WHOLE = "[role=dialog], [role=main]";
const CONTROLS =
  "a[href], button, input, textarea, [role=radio], [role=checkbox], [role=switch], [role=tab], [role=slider], [tabindex='0']";
const WRITING = "input, textarea";

const canUse = (e: Element) =>
  e.getClientRects().length > 0 &&
  !e.matches(":disabled, [aria-disabled=true]") &&
  !e.closest("[inert], [aria-hidden=true]") &&
  getComputedStyle(e).visibility !== "hidden";
const controlsIn = (e: Element | Document) => [...e.querySelectorAll(CONTROLS)].filter(canUse);
const isBefore = (a: Element, b: Element) =>
  !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

/** The last thing they used was the keyboard, so they need to see where they are. */
let keys = false;
let acted = false;
if (typeof document !== "undefined") {
  const on = <K extends keyof DocumentEventMap>(type: K, hear: (e: DocumentEventMap[K]) => void) =>
    document.addEventListener(type, hear, { capture: true, passive: true });
  on("keydown", (e) => {
    acted = true;
    // Writing says nothing about how they get around, and neither does a shortcut.
    const writing = e.key !== "Tab" && (e.target as Element).matches?.(WRITING);
    if (!writing && !e.metaKey && !e.ctrlKey && !e.altKey) keys = true;
  });
  on("pointerdown", () => {
    acted = true;
    keys = false;
  });
  // A screen reader can press something with neither.
  on("click", () => (acted = true));
}
export const hasActed = () => acted;

/** The tabs are drawn by expo-router, so theirs comes from here as well. */
const TAB_RING =
  "[role=tab]:focus-visible { outline: 3px solid var(--ring); outline-offset: -3px }";
let tabs: HTMLStyleElement | undefined;
export function setRing(color: string) {
  document.documentElement.style.setProperty("--ring", color);
  if (tabs) return;
  tabs = document.createElement("style");
  tabs.textContent = TAB_RING;
  document.head.append(tabs);
}

/** Words on their own can't have focus until they are told so. Nobody can tab to them. */
export function focusOn(spot: Spot | null) {
  const to = asElement(spot);
  if (!to?.isConnected) return;
  if (!to.matches(CONTROLS)) {
    to.tabIndex = -1;
    // The page can be at a slant or on its way in, so the ring stays clear of the words.
    Object.assign(to.style, {
      outline: keys ? "3px solid var(--ring)" : "none",
      outlineOffset: "4px",
    });
    to.addEventListener("blur", () => (to.style.outline = "none"), { once: true });
    // Over a heading further down there is another part of the page, which they have read.
    if (to.matches("[aria-level='1']")) readWith(to);
  }
  to.focus({ preventScroll: true });
  if (keys) bringIntoView(to);
}

/** By hand: a browser would also scroll sideways, to something that is still sliding in. */
function bringIntoView(to: Element) {
  let page = to.parentElement;
  while (page && !/auto|scroll/.test(getComputedStyle(page).overflowY)) page = page.parentElement;
  if (!page) return;
  const [at, seen] = [to.getBoundingClientRect(), page.getBoundingClientRect()];
  if (at.top < seen.top) page.scrollTop -= seen.top - at.top + 12;
  else if (at.bottom > seen.bottom) page.scrollTop += at.bottom - seen.bottom + 12;
}

const WITH_TITLE = "read-with-title";
/**
 * Landing on a title passes by what stands over it: the small line ("Kitchen", "Question 2 of 6")
 * and how far along it is. They are read out right after the title.
 */
function readWith(title: HTMLElement) {
  document.querySelector(`[aria-describedby=${WITH_TITLE}]`)?.removeAttribute("aria-describedby");
  const bar = title.closest(WHOLE)?.querySelector("[role=progressbar]");
  const over = linesOver(title);
  const words = spoken(...over, bar?.getAttribute("aria-valuetext"));
  if (!words) return;
  const note = document.getElementById(WITH_TITLE) ?? document.createElement("div");
  Object.assign(note, { id: WITH_TITLE, hidden: true, textContent: words });
  document.body.append(note);
  title.setAttribute("aria-describedby", WITH_TITLE);
}

/** Everything above the title, up to the first thing that can be pressed. */
function linesOver(title: HTMLElement) {
  const over: string[] = [];
  for (let at: Element | null = title; at && !at.matches(WHOLE); at = at.parentElement)
    for (let e = at.previousElementSibling; e; e = e.previousElementSibling) {
      if (e.matches(CONTROLS) || e.querySelector(CONTROLS)) return over;
      if (!e.matches("[aria-hidden=true]")) over.unshift(linesOf(e as HTMLElement));
    }
  return over;
}

/** A <T> holds its last words together with a space that can't break. Here it is any other space. */
const plain = (words: string | null | undefined) => (words ?? "").replaceAll("\u00a0", " ").trim();

/** Each piece of text by itself: run together, "Kitchen" and "2 of 6" would be one word. */
const linesOf = (e: HTMLElement) =>
  spoken(
    ...plain(e.innerText ?? e.textContent)
      .split(/\n+/)
      .map((s) => s.trim()),
  );

/** Some browsers leave focus on a button that has just been turned off, where no key works. */
export const isLost = () => {
  const now = document.activeElement;
  return !now || now === document.body || now.matches(":disabled, [aria-disabled=true]");
};
export const isWriting = () => !!document.activeElement?.matches(WRITING);

/** Safari doesn't give focus to a button that is clicked, so there the last press has to say so. */
export const holdsFocus = (spot: Spot | null, pressed: boolean) =>
  !!asElement(spot)?.contains(document.activeElement) || (pressed && isLost());

/**
 * Takes down where a control is before it goes. Afterwards the next one after that place is
 * nearest, or else the one before it, looking in the same row first, then in the list, and so on.
 */
export function besides(spot: Spot | null): (title: Spot | null) => Spot | null {
  const from = asElement(spot);
  const places: { around: Element; at: Element; before: Element[] }[] = [];
  for (
    let at: Element | null = from;
    at?.parentElement && !at.matches(WHOLE);
    at = at.parentElement
  ) {
    const before: Element[] = [];
    for (let e = at.previousElementSibling; e; e = e.previousElementSibling) before.push(e);
    places.push({ around: at.parentElement, at, before });
  }
  return (title) => {
    const top = asElement(title);
    for (const { around, at, before } of places) {
      if (!around.isConnected) continue;
      const mark = at.isConnected ? at : before.find((e) => e.isConnected);
      const near = controlsIn(around).filter(
        (e) =>
          e !== from &&
          // On a phone, moving to a box to write in brings up the keyboard over the page.
          (keys || !e.matches(WRITING)) &&
          // The Back button is over every title, and is never what they were about to do.
          !(top && around.contains(top) && isBefore(e, top)),
      );
      const next = near.find((e) => !mark || (isBefore(mark, e) && !mark.contains(e)));
      if (near.length) return asSpot(next ?? near.at(-1));
    }
    return title;
  };
}

const HEADINGS = "[role=heading], h1, h2, h3";
export function headingOver(spot: Spot | null): () => Spot | null {
  const from = asElement(spot);
  const page = from?.closest(WHOLE);
  const over = page ? [...page.querySelectorAll(HEADINGS)].filter((h) => isBefore(h, from!)) : [];
  return () => asSpot(over.findLast((h) => h.isConnected && h.getClientRects().length > 0));
}

export const nameOf = (spot: Spot | null) => {
  const e = asElement(spot);
  return e ? plain(e.getAttribute("aria-label") ?? e.textContent) : "";
};

export function findAgain(name: string, near: Spot | null): Spot | null {
  const page = asElement(near)?.closest(WHOLE);
  if (!name || !page) return null;
  return asSpot(controlsIn(page).find((e) => nameOf(asSpot(e)) === name));
}

export const firstOf = (spots: Spot[]): Spot | null =>
  spots
    .filter((spot) => asElement(spot)?.isConnected)
    .sort((a, b) => (isBefore(asElement(a)!, asElement(b)!) ? -1 : 1))[0] ?? null;
export const wordsOf = (spot: Spot | null) => plain(asElement(spot)?.textContent);

export const setLevel = (spot: Spot, level: number) =>
  asElement(spot)?.setAttribute("aria-level", String(level));

/** What a control was called, and what it is called in place of that. */
const called = new WeakMap<Element, { own: string; now: string | null }>();

/**
 * A question stands on the page and is also the name of its answers, so it would be read twice in
 * a row. Under a title that asks it, the answers get another name. A smaller line that asks it is
 * left to the eye, and the name says it. The words on a button are its name, so they stay, like a
 * title.
 */
export function hearOnce(spot: Spot | null, instead: string | null, asked?: string) {
  const e = asElement(spot);
  if (!e) return;
  const label = e.getAttribute("aria-label");
  const known = called.get(e);
  const own = known && known.now === label ? known.own : label;
  if (!own) return;
  const question = plain(asked ?? own);
  const page = e.closest(WHOLE) ?? document.body;
  const title = [...page.querySelectorAll(HEADINGS)].some(
    (h) => plain(h.textContent) === question && isBefore(h, e),
  );
  const over = title ? null : labelOver(e, question);
  const now = title || over?.closest(CONTROLS) ? instead : own;
  called.set(e, { own, now });
  if (now === null) e.removeAttribute("aria-label");
  else if (now !== label) e.setAttribute("aria-label", now);
  if (now === own) over?.setAttribute("aria-hidden", "true");
}

/** The line right over it, in the group they are both in. */
function labelOver(e: Element, words: string) {
  let at: Element | null = e;
  for (let up = 0; up < 3 && at && !at.matches(WHOLE); up++, at = at.parentElement)
    for (let over = at.previousElementSibling; over; over = over.previousElementSibling) {
      const lines = [over, ...over.querySelectorAll("*")];
      // The innermost: a word like "let-go" is a piece of its own in there.
      const line = lines.findLast((l) => plain(l.textContent) === words);
      if (line) return line;
    }
  return null;
}

/** A panel is called what its title says. The window it is drawn in is the dialog, if any. */
export function nameDialog(title: Spot | null) {
  const e = asElement(title);
  let dialog: Element | null = null;
  for (let at = e; at; at = at.parentElement) if (at.matches("[aria-modal]")) dialog = at;
  if (!e || !dialog) return;
  e.id ||= `title-${(titles += 1)}`;
  dialog.setAttribute("aria-labelledby", e.id);
  // A long story moves under the arrow keys, so a browser stops on the part that moves too. Without
  // a name of its own it would be called by every word in it.
  for (let at = e.parentElement; at && at !== dialog; at = at.parentElement) {
    if (getComputedStyle(at).overflowY !== "auto") continue;
    at.setAttribute("role", "article");
    at.setAttribute("aria-labelledby", e.id);
  }
}
let titles = 0;

export const setPageTitle = (title: string) => {
  document.title = title;
};
