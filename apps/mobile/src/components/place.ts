/**
 * Where focus goes. For someone who listens to the app, or gets around it by keyboard, focus is
 * where they are on the page. It must say where they have arrived, and it must never be lost.
 *
 * - A page that opens puts it on the page's title. So does a new step, and a tab.
 * - Going back returns it to the control they left by, if that is still there.
 * - When the control in use goes away or is turned off, it moves to the nearest one.
 * - A panel that closes gives it back to what opened it, or to the heading over where that was.
 *
 * Places lie inside one another: a page of the app (page.tsx), a <Screen> in it, a step in that
 * (<StepSwap>). Every title and every button tells the place it is in that it is there, so a
 * screen needs nothing from here, except `moveFocus` when it knows better.
 */
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { Platform } from "react-native";
import type { TextInstance, ViewInstance } from "react-native";
import * as focus from "./focus";
import type { Spot } from "./focus";
import { hush } from "./say";

/** Screen readers ignore a move made while the last press is still settling. */
const SETTLE = 120;

/** How long a press gets to lose the focus it had. Copying does, in a browser. */
const PRESS_OVER = 300;

/** How long a page that is still being fetched is waited for, before focus is left alone. */
const FETCHED = 3000;

/** A panel fades out first, and then a browser goes back to what opened it. */
const PANEL_GONE = 450;

/** Who has the say when two things happen at once. A page that opens has the last word. */
const RANKS = ["nearest", "title", "page"] as const;
type Rank = (typeof RANKS)[number];
let next: { rank: Rank; timer: ReturnType<typeof setTimeout> } | null = null;

/** Moves focus in a moment. `to` is asked then, once everything is in its place. */
function send(rank: Rank, to: () => Spot | null, wait = SETTLE) {
  if (next && RANKS.indexOf(next.rank) > RANKS.indexOf(rank)) return () => {};
  if (next) clearTimeout(next.timer);
  const move = () => {
    next = null;
    focus.focusOn(to());
  };
  const mine = { rank, timer: setTimeout(move, wait) };
  next = mine;
  return () => {
    clearTimeout(mine.timer);
    if (next === mine) next = null;
  };
}

/**
 * Moves focus to something, when a press has done its work. For a screen that knows better than
 * "the nearest control": the line that was added, the box that has opened.
 */
export function moveFocus(to: RefObject<Spot | null>) {
  send("title", () => to.current);
}

interface Control {
  /** Still on the page, and turned on. */
  there: boolean;
}
/** The way out of a page is also the way back into it. */
interface Press {
  control: Control;
  place: Place | null;
  spot: Spot | null;
  name: string;
}
let last: Press | null = null;
let pressedAny = false;

/** For a press that leads away without being on the page: a tab. */
export function forgetPress() {
  last = null;
  pressedAny = true;
}
/** Before that the page has only just opened, and whatever opened it has the say. */
export const hasActed = () => pressedAny || focus.hasActed();

export class Place {
  private titles = new Map<Spot, { level: number; words: string }>();
  /** What was pressed to leave each page or step that was here before, the latest last. */
  private ways = new Map<string, Press>();
  /** The page that went away this very moment, if another is about to take its place. */
  private left: string | null = null;
  /** Told when a title comes, goes or changes its words. */
  private onTitle?: () => void;
  /** What a browser calls the page, where that isn't its title. */
  private name?: string;
  /** They have come, but the title hasn't. It gets focus as soon as it is there. */
  private late: { to: () => Spot | null; until: number } | null = null;
  /** For a panel: what it was opened with, and the heading over that. */
  private opener: { way: Press; heading: () => Spot | null } | null = null;
  /** For a panel on its way out: the page behind it has the say, and nothing in here. */
  closing = false;
  /** Whether they are here now. Whatever opens while they are is a new page to them. */
  here = false;

  constructor(
    readonly around: Place | null,
    /** Lies over the page, and has a title of its own. */
    readonly panel = false,
  ) {}

  /** The outermost place: the page of the app, or the panel over it. */
  get whole(): Place {
    return this.around && !this.panel ? this.around.whole : this;
  }

  /** The title of the page: the first top-level heading, or the first heading without one. */
  get title(): Spot | null {
    const all = [...this.titles.keys()];
    const top = all.filter((spot) => this.titles.get(spot)?.level === 1);
    return focus.firstOf(top.length ? top : all);
  }
  get words() {
    const { title } = this;
    return (title && this.titles.get(title)?.words) || focus.wordsOf(title);
  }

  add(spot: Spot, level: number, words: string): () => void {
    this.titles.set(spot, { level, words });
    this.changed();
    if (level === 1) focus.nameDialog(spot);
    const { late } = this;
    this.late = null;
    if (late && performance.now() < late.until) send("page", late.to);
    const leave = this.panel ? undefined : this.around?.add(spot, level, words);
    return () => {
      this.titles.delete(spot);
      this.changed();
      leave?.();
    };
  }
  private changed() {
    if (this.whole === this) {
      // A page has one title. Another line set just as large is a heading under it.
      const { title } = this;
      this.titles.forEach(({ level }, spot) => {
        if (level === 1) focus.setLevel(spot, spot === title ? 1 : 2);
      });
    }
    this.onTitle?.();
  }

  /** They come to this page. What comes back is for when they leave it. */
  come() {
    this.here = true;
    return () => {
      this.here = false;
      this.late = null;
    };
  }
  /** Tells `hear` what the page is called, now and whenever that changes: its title, and `given`. */
  hearName(hear: (title: string, given?: string) => void) {
    this.onTitle = () => hear(this.words, this.name);
    this.onTitle();
    return () => {
      this.onTitle = undefined;
    };
  }
  nameWhole(name: string | undefined) {
    if (name === undefined) return;
    const { whole } = this;
    whole.name = name;
    whole.onTitle?.();
    return () => {
      whole.name = undefined;
      whole.onTitle?.();
    };
  }

  private holds(place: Place | null): boolean {
    return !!place && (place === this || this.holds(place.around));
  }
  /** The last press, if it was in here. When the page is left, that is what they left it by. */
  get wayOut() {
    return last && this.holds(last.place) ? last : null;
  }
  /** Finds what they left by, wherever it is once the page is back. */
  wayBack(way: Press | null | undefined) {
    return () =>
      way ? ((way.control.there ? way.spot : null) ?? focus.findAgain(way.name, this.title)) : null;
  }

  /** One page or step in here took the place of another. Says what to go back to in it, if any. */
  turn(from: string, to: string, back = this.ways.has(to)) {
    const way = back ? this.ways.get(to) : null;
    if (!back && this.wayOut) this.ways.set(from, this.wayOut);
    if (back) {
      // Whatever was opened from there is closed again, and opens as new another time.
      const later = [...this.ways.keys()];
      later.slice(Math.max(later.indexOf(to), 0)).forEach((page) => this.ways.delete(page));
    }
    return this.wayBack(way);
  }
  /** A <Screen> comes, in place of the one that has just gone or over something. */
  opened(page: string) {
    return this.left === null ? undefined : this.turn(this.left, page);
  }
  closed(page: string) {
    this.left = page;
    // Another one comes in the same breath, or not at all.
    queueMicrotask(() => (this.left = null));
  }

  /** Puts focus on `back` if it is there, and on the title if not. */
  arrive(rank: "title" | "page", back?: () => Spot | null, wait?: number) {
    hush();
    const to = () => back?.() ?? this.title ?? (focus.isLost() ? this.whole.title : null);
    const now = () => {
      if (focus.isWriting()) return null;
      const spot = to();
      if (!spot && this.here) this.late = { to: now, until: performance.now() + FETCHED };
      return spot;
    };
    return send(rank, now, wait);
  }

  openPanel() {
    this.closing = false;
    this.opener = last && { way: last, heading: focus.headingOver(last.spot) };
    return this.arrive("page", undefined, 0);
  }
  /** What opened it can be gone by now. Then they are where it was. */
  closePanel() {
    this.closing = true;
    const { opener } = this;
    const page = this.around?.whole;
    const to = () => page?.wayBack(opener?.way)() ?? opener?.heading() ?? page?.title ?? null;
    send("nearest", () => (focus.isLost() ? to() : null), PANEL_GONE);
  }
}

export const PlaceContext = createContext<Place | null>(null);

export function usePlace(panel?: boolean) {
  const around = useContext(PlaceContext);
  return useState(() => new Place(around, panel))[0];
}

/** For <Screen>. One that opens while they are here is another page, whatever the address says. */
export function useScreenPlace() {
  const place = usePlace();
  useLayoutEffect(() => {
    const { around } = place;
    if (!around) return;
    const back = around.opened(place.words);
    if (around.whole.here && hasActed()) place.arrive("page", back);
    // Its title is still there: a parent is told before its children that it goes.
    return () => around.closed(place.words);
  }, [place]);
  return place;
}

/** For <T>: tells the place it is in that a heading is there. */
export function useHeading(level: number, words: string) {
  const place = useContext(PlaceContext);
  const spot = useRef<TextInstance>(null);
  useLayoutEffect(
    () => (level && spot.current ? place?.add(spot.current, level, words) : undefined),
    [level, words, place],
  );
  return spot;
}

/**
 * For anything that is pressed: where focus goes if that makes it go away or turns it off. Every
 * button of the kit has this already.
 *
 *   const { spot, notePress } = useKeepFocus(disabled, fallback);
 *   <Pressable ref={spot} disabled={disabled} onPress={() => { notePress(); save(); }} />
 *
 * Focus goes to `fallback` if it is there, else to the nearest control, else to the title.
 */
export function useKeepFocus<S extends Spot = ViewInstance>(
  off: boolean,
  fallback?: RefObject<Spot | null>,
) {
  const place = useContext(PlaceContext);
  const spot = useRef<S>(null);
  const own = useRef<Control>({ there: true });
  const instead = useRef(fallback);
  useEffect(() => {
    instead.current = fallback;
  });
  useLayoutEffect(() => {
    if (off) return;
    const control = own.current;
    control.there = true;
    // Called as it goes or is turned off, while the page around it is still as it was.
    return () => {
      control.there = false;
      if (place?.whole.closing) return;
      const { current } = spot;
      if (!focus.holdsFocus(current, last?.control === control)) return;
      const title = place?.title ?? null;
      const nearest = focus.besides(current);
      const given = instead.current;
      send("nearest", () => {
        if (!focus.isLost()) return null;
        const now = place?.title ?? null;
        // With another title the whole page was turned, and the title says to what.
        return given?.current ?? (now === title ? nearest(now) : now);
      });
    };
  }, [off, place]);
  const notePress = () => {
    const { current } = spot;
    last = { control: own.current, place, spot: current, name: focus.nameOf(current) };
    pressedAny = true;
    // Whatever happened, focus is on something afterwards. A phone sees to that itself.
    if (Platform.OS !== "web") return;
    const { current: control } = own;
    const now = () => (control.there ? spot.current : null) ?? place?.whole.title ?? null;
    send("nearest", () => (focus.isLost() ? now() : null), PRESS_OVER);
  };
  return { spot, notePress };
}
