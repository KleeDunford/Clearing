/**
 * What is said aloud, and where a browser hears it. The part of announce.tsx that draws nothing, so
 * that a page can hush what the last one said without knowing about text.
 */
import { AccessibilityInfo, Platform } from "react-native";

export interface Saying {
  words: string;
  /** "now" cuts in, for something that went wrong. */
  when: "next" | "now";
}

/** Browsers say what is put into a region that was already there, and only if it is new to it. */
const GATHER = 150;
/** Then it is gone again, so nobody who reads down the page finds it there. */
const HEARD = 4000;
/** The least that anything stays: a screen reader can be a moment late. */
const LEAST = 1000;

interface Region {
  show: (said: Saying | null) => void;
  since: number;
  /** Takes away what it says. Undefined when it says nothing. */
  over?: ReturnType<typeof setTimeout>;
}
/** The last one on the page is the one to use: an open panel makes everything else unheard. */
const regions: Region[] = [];
let waiting: Saying[] = [];
let gather: ReturnType<typeof setTimeout> | undefined;
let turn = "";

/**
 * Says what has just changed, to someone who listens to the app: "Added.", "Now 2 of 5". For
 * anything that happens away from where they are. What they can see is up to the screen.
 *
 *   say(words.added);
 *   say(words.notSaved, "now");       cuts in, for something that went wrong
 */
export function say(words: string, when: Saying["when"] = "next") {
  if (!words) return;
  if (Platform.OS === "web") {
    waiting.push({ words, when });
    clearTimeout(gather);
    gather = setTimeout(speak, GATHER);
  } else if (Platform.OS === "ios") {
    AccessibilityInfo.announceForAccessibilityWithOptions(words, { queue: when === "next" });
  } else AccessibilityInfo.announceForAccessibility(words);
}

function speak() {
  const all = waiting;
  waiting = [];
  const region = regions.at(-1);
  if (!region) return;
  // The same words twice would be no news to it. A space at the end makes them new.
  turn = turn ? "" : "\u00a0";
  region.show({
    words: all.map((s) => s.words).join(" ") + turn,
    when: all.some((s) => s.when === "now") ? "now" : "next",
  });
  region.since = performance.now();
  stopIn(region, HEARD);
}

/** Each region has its own end, or what the page said last would stay while a panel is talking. */
function stopIn(region: Region, ms: number) {
  clearTimeout(region.over);
  region.over = setTimeout(() => {
    region.over = undefined;
    region.show(null);
  }, ms);
}

/** Another page or step has come up, and what was said belongs to the one before. */
export function hush() {
  for (const region of regions)
    if (region.over) stopIn(region, Math.max(0, LEAST - (performance.now() - region.since)));
}

/** For <Announcer>. What comes back takes the region away again. */
export function listen(show: Region["show"]) {
  const region: Region = { show, since: 0 };
  regions.push(region);
  return () => {
    clearTimeout(region.over);
    regions.splice(regions.indexOf(region), 1);
  };
}
