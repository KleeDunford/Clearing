import { useIsFocused } from "expo-router";
import { useEffect, useRef } from "react";

/**
 * The browser's own Back, which on a phone is the way back of the phone. It does what the arrow or
 * the X on the page does: it closes the panel on top, or goes one step back in a flow, and leaves
 * them on the page.
 *
 * A browser can't be asked to stay, but it can be given something to go back from. Each panel and
 * each step gets an entry of its own in the history, over the entry of its page. Back takes the
 * uppermost one, and then only what lies on the page hears of it, and not the router.
 *
 * What was closed by its own button leaves its entry behind. Nobody notices: the next Back goes
 * past it, and the next panel uses it again.
 */

interface Way {
  steps: number;
  /** When it was opened: the latest is the uppermost. */
  since: number;
  goBack: () => void;
}
/** What lies over the page in front. */
const ways = new Set<Way>();
let opened = 0;
const wanted = () => [...ways].reduce((sum, way) => sum + way.steps, 0);
const uppermost = () =>
  [...ways].filter((way) => way.steps > 0).sort((a, b) => b.since - a.since)[0];

/** Where an entry stands in the history, and how many steps it lies over its page. */
interface Entry {
  place: number;
  over: number;
}
let at: Entry = { place: 0, over: 0 };
/** What the router keeps on this entry, and the address if it changed under a panel or a step. */
let router: object | null = null;
let moved: string | undefined;
/** How many steps each page had over it when it was left, by its last place. */
const left: number[] = [];
let own: Pick<History, "pushState" | "replaceState" | "go"> | null = null;

/** Until then the browser is on its way to another entry, and none may be added. */
let travelling = 0;
/** As long as the router waits for it. */
const TRAVELS = 100;
function travel(steps: number) {
  travelling = performance.now() + TRAVELS;
  own?.go(steps);
}

/** The router's own calls go through here, so that each entry knows its place. */
function start() {
  if (typeof window === "undefined") return;
  // By its full name every time: the preview puts a history of its own in its place.
  const now = () => (window.history.state as { way?: Entry } | null)?.way;
  own = {
    pushState: window.history.pushState.bind(window.history),
    replaceState: window.history.replaceState.bind(window.history),
    go: window.history.go.bind(window.history),
  };
  at = now() ?? at;
  router = window.history.state as object | null;
  window.history.pushState = (state: object | null, _title, to) => {
    left[at.place] = at.over;
    at = { place: at.place + 1, over: 0 };
    router = state;
    moved = undefined;
    own?.pushState({ ...state, way: at }, "", to);
  };
  window.history.replaceState = (state: object | null, _title, to) => {
    router = state;
    moved = at.over ? to?.toString() : undefined;
    own?.replaceState({ ...state, way: at }, "", to);
  };
  // The router counts pages. It says "one back", and a page can have several entries.
  window.history.go = (pages = 0) => {
    if (pages >= 0) return travel(pages);
    let page = at.place - at.over;
    for (let i = pages + 1; i < 0; i++) page -= 1 + (left[page - 1] ?? 0);
    travel(page - 1 - at.place);
  };
  // Heard before the router hears it: this file is loaded first, and it listens on the way down.
  window.addEventListener(
    "popstate",
    (e) => {
      const from = at;
      travelling = 0;
      at = now() ?? { place: 0, over: 0 };
      if (at.place >= from.place || at.place < from.place - from.over) {
        router = window.history.state as object | null;
        moved = undefined;
        return;
      }
      // Still on the same page, one step lower.
      e.stopImmediatePropagation();
      own?.replaceState({ ...router, way: at }, "", moved);
      const steps = wanted();
      if (steps > at.over) uppermost()?.goBack();
      // That step was left behind by something closed long ago. They meant the one before it.
      else travel(steps - 1 - at.over);
      if (!at.over) moved = undefined;
      settle();
    },
    true,
  );
}
start();

/** Gives every step an entry, once the page and the router have both done their part. */
let timer: ReturnType<typeof setTimeout> | undefined;
function settle() {
  clearTimeout(timer);
  timer = setTimeout(
    () => {
      if (performance.now() < travelling) return settle();
      for (let more = wanted() - at.over; more > 0; more--) {
        at = { place: at.place + 1, over: at.over + 1 };
        own?.pushState({ ...router, way: at }, "");
      }
    },
    Math.max(0, travelling - performance.now()),
  );
}

/**
 * `steps`: how many times Back is answered here before it leaves the page. 1 for an open panel and
 * 0 for a closed one; in a flow, the steps that are behind them. `goBack` goes one of them back.
 */
export function useWayBack(steps: number, goBack: () => void) {
  // Something lies over this page: that has a history of its own, and this waits for it.
  const inFront = useIsFocused();
  const latest = useRef(goBack);
  useEffect(() => {
    latest.current = goBack;
  });
  const way = useRef<Way>(null);
  useEffect(() => {
    const mine = (way.current ??= { steps: 0, since: 0, goBack: () => latest.current() });
    if (steps > 0 && !mine.steps) mine.since = opened += 1;
    mine.steps = steps;
    if (inFront) ways.add(mine);
    settle();
    return () => void ways.delete(mine);
  }, [steps, inFront]);
}

/** A phone's app only. */
export function usePhoneBack(_goBack?: () => void) {}
